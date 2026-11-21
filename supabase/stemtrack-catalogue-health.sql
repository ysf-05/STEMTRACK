-- Install after source-pilot and source-availability. Only aggregate health is public.
create table if not exists private.opportunity_catalogue_health (
  environment text primary key check (environment in ('staging','production')),
  last_attempt_at timestamptz not null,
  last_success_at timestamptz,
  source_count integer not null check (source_count > 0),
  successful_sources integer not null check (successful_sources between 0 and source_count)
);
alter table private.opportunity_catalogue_health enable row level security;
revoke all on private.opportunity_catalogue_health from public, anon, authenticated, service_role;

create table if not exists private.opportunity_catalogue_sync_lease (
  environment text primary key check (environment in ('staging','production')),
  token uuid not null,
  expires_at timestamptz not null
);
alter table private.opportunity_catalogue_sync_lease enable row level security;
revoke all on private.opportunity_catalogue_sync_lease from public, anon, authenticated, service_role;

create or replace function public.stemtrack_catalogue_health() returns jsonb
  language sql stable security definer set search_path = '' as $$
    select jsonb_build_object(
      'environment', environment,
      'lastAttemptAt', last_attempt_at,
      'lastSuccessAt', last_success_at,
      'sourceCount', source_count,
      'successfulSources', successful_sources
    )
    from private.opportunity_catalogue_health
    order by (environment = 'production') desc
    limit 1;
$$;
revoke all on function public.stemtrack_catalogue_health() from public, anon, authenticated, service_role;
grant execute on function public.stemtrack_catalogue_health() to anon, authenticated;
