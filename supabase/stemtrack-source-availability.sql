-- Apply after the existing opportunity schema and source pilot setup.
-- Install the compatible website before binding any public records.
create table if not exists private.opportunity_source_links (
  source_id text not null references private.opportunity_source_pilot(source_id),
  posting_id text not null,
  opportunity_id text not null unique references private.opportunity_reviews(id) on delete cascade,
  primary key (source_id, posting_id)
);
alter table private.opportunity_source_links enable row level security;
revoke all on private.opportunity_source_links from public, anon, authenticated, service_role;

create table if not exists public.opportunity_source_availability (
  opportunity_id text primary key references public.opportunities(id) on delete cascade,
  availability text not null check (availability in ('active', 'review', 'closed')),
  last_seen_at timestamptz not null
);
alter table public.opportunity_source_availability enable row level security;
revoke all on public.opportunity_source_availability from public, anon, authenticated, service_role;
grant select on public.opportunity_source_availability to anon, authenticated;
drop policy if exists source_availability_read on public.opportunity_source_availability;
create policy source_availability_read on public.opportunity_source_availability for select to anon, authenticated
  using (exists (select 1 from public.opportunities where id = opportunity_id));

create or replace function private.project_source_availability() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.opportunity_source_availability (opportunity_id, availability, last_seen_at)
  select link.opportunity_id,
    case when row->>'status' in ('closed', 'archived') then 'closed'
         when row->>'status' = 'active' then 'active' else 'review' end,
    (row->>'lastSeen')::timestamptz
  from jsonb_array_elements(new.state->'observations') as row
  join private.opportunity_source_links as link on link.source_id = new.source_id and link.posting_id = row->'posting'->>'id'
  join public.opportunities as opportunity on opportunity.id = link.opportunity_id
  on conflict (opportunity_id) do update set availability = excluded.availability, last_seen_at = excluded.last_seen_at
    where (opportunity_source_availability.availability, opportunity_source_availability.last_seen_at)
      is distinct from (excluded.availability, excluded.last_seen_at);
  return new;
end;
$$;
revoke all on function private.project_source_availability() from public, anon, authenticated, service_role;
drop trigger if exists project_source_availability on private.opportunity_source_pilot;
create trigger project_source_availability after update of state on private.opportunity_source_pilot
for each row execute function private.project_source_availability();

create or replace function public.stemtrack_public_opportunities() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(
    case when lifecycle.availability in ('review', 'closed')
         then payload || jsonb_build_object('sourceAvailability', lifecycle.availability)
         when lifecycle.last_seen_at < now() - interval '7 days'
         then payload || '{"sourceAvailability":"review"}'::jsonb
         else payload end order by position, id), '[]'::jsonb)
  from public.opportunities
  left join public.opportunity_source_availability as lifecycle on lifecycle.opportunity_id = id;
$$;
