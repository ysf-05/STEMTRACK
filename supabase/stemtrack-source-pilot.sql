-- Staging setup for the shadow ingestion pilot. Apply with the staging administrator.
create table if not exists private.opportunity_source_pilot (
  source_id text primary key check (source_id ~ '^[a-z][a-z0-9-]{1,63}$'),
  version integer not null check (version > 0),
  state jsonb not null check (jsonb_typeof(state) = 'object'),
  updated_at timestamptz not null default now()
);

alter table private.opportunity_source_pilot enable row level security;
revoke all on private.opportunity_source_pilot from public, anon, authenticated, service_role;
