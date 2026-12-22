-- Add after source availability. First deploy a reader that accepts "warning".
-- Check history stays private. A warning is not an authoritative closure.
-- Fail the entire per-board transaction on a concurrent source or editorial write.
create or replace function private.require_catalogue_rows(written bigint, expected bigint)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if written is distinct from expected then
    raise exception 'Concurrent catalogue change. Retry with a fresh snapshot.';
  end if;
end;
$$;
revoke all on function private.require_catalogue_rows(bigint,bigint) from public,anon,authenticated,service_role;

alter table public.opportunity_source_availability
  add column if not exists warning_since timestamptz,
  add column if not exists first_failure_at timestamptz;

create or replace function private.project_source_availability() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.opportunity_source_availability as existing
    (opportunity_id, availability, last_seen_at, warning_since, first_failure_at)
  select link.opportunity_id,
    case when row->>'status' in ('closed', 'archived') then 'closed'
         when row->>'status' = 'active' then 'active' else 'review' end,
    (row->>'lastSeen')::timestamptz, null, null
  from jsonb_array_elements(new.state->'observations') as row
  join private.opportunity_source_links as link on link.source_id = new.source_id and link.posting_id = row->'posting'->>'id'
  join public.opportunities as opportunity on opportunity.id = link.opportunity_id
  where not (coalesce(new.state->'rechecks','{}'::jsonb) ? link.opportunity_id)
  on conflict (opportunity_id) do update set availability = excluded.availability, last_seen_at = excluded.last_seen_at,
    warning_since = null, first_failure_at = null
    where existing.first_failure_at is not null or (existing.availability, existing.last_seen_at)
      is distinct from (excluded.availability, excluded.last_seen_at);

  -- Also covers older imports before their first confirmed binding. Only a
  -- matching published platform, requisition and canonical ID can be affected.
  insert into public.opportunity_source_availability as existing
    (opportunity_id, availability, last_seen_at, warning_since, first_failure_at)
  select review.id,
    case when check_item->>'status' = 'closed' then 'closed'
         when check_item->>'status' = 'unconfirmed' then 'active' else 'review' end,
    (review.record->>'lastVerified')::date::timestamptz,
    (check_item->>'warningSince')::timestamptz,
    (check_item->>'failedAt')::timestamptz
  from jsonb_each(new.state->'rechecks') as checks(record_id,check_item)
  join private.opportunity_reviews review on review.id=record_id
    and review.source_job_id=check_item->>'postingId' and review.source_platform=check_item->>'platform'
    and review.record->>'lastVerified'=check_item->>'lastVerified'
  join public.opportunities opportunity on opportunity.id=review.id
  left join private.opportunity_source_links link on link.opportunity_id=review.id
  where link.source_id is null or link.source_id=new.source_id
  on conflict (opportunity_id) do update set availability=excluded.availability,
    warning_since=excluded.warning_since, first_failure_at=excluded.first_failure_at
    where existing.availability='active' or excluded.availability='closed';
  return new;
end;
$$;
drop trigger if exists project_source_availability on private.opportunity_source_pilot;
create trigger project_source_availability after insert or update of state on private.opportunity_source_pilot
for each row execute function private.project_source_availability();

create or replace function public.stemtrack_public_opportunities() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(
    case when lifecycle.availability in ('review', 'closed')
         then payload || jsonb_build_object('sourceAvailability', lifecycle.availability)
         when lifecycle.first_failure_at is not null and (payload->>'lastVerified')::date > lifecycle.first_failure_at::date
           then payload
         when lifecycle.warning_since is not null then payload || jsonb_build_object('sourceAvailability',
           case when lifecycle.warning_since + interval '7 days' > now() then 'warning' else 'review' end)
         when lifecycle.first_failure_at + interval '7 days' <= now()
           then payload || '{"sourceAvailability":"review"}'::jsonb
         when lifecycle.first_failure_at is null and lifecycle.last_seen_at < now() - interval '7 days'
           then payload || '{"sourceAvailability":"review"}'::jsonb
         else payload end order by position, id), '[]'::jsonb)
  from public.opportunities
  left join public.opportunity_source_availability as lifecycle on lifecycle.opportunity_id = id;
$$;
