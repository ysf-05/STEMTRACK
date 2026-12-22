import type { SourceId, SourceState } from './source-pilot.ts';

export const stagingProject = 'fnadzysokkdvolnrnzbo';
const literal = (value: string) => "'" + value.replaceAll("'", "''") + "'";

export function assertStagingConnection(connection: string) {
  let url: URL;
  try {
    url = new URL(connection);
  } catch {
    throw new Error('Expected the STEMTRACK staging Postgres connection');
  }
  const direct =
    url.hostname === `db.${stagingProject}.supabase.co` &&
    url.username === 'postgres';
  const pooler =
    /^[a-z0-9-]+\.pooler\.supabase\.com$/.test(url.hostname) &&
    url.username === `postgres.${stagingProject}`;
  if (
    !['postgresql:', 'postgres:'].includes(url.protocol) ||
    (!direct && !pooler) ||
    url.pathname !== '/postgres' ||
    [...url.searchParams.keys()].some((key) => key !== 'sslmode')
  ) {
    throw new Error('Expected the STEMTRACK staging Postgres connection');
  }
  url.searchParams.set('sslmode', 'verify-full');
  return url.href;
}

export function readSourceSql(source: SourceId) {
  return `select jsonb_build_object('version', version, 'state', state) from private.opportunity_source_pilot where source_id = ${literal(source)}`;
}

export function bindSourceSql(
  source: SourceId,
  postingId: string,
  opportunityId: string,
  revision?: string,
) {
  if (
    !/^[a-z][a-z0-9-]{1,63}$/.test(source) ||
    !/^(?:\d+|[a-f0-9-]{36})$/i.test(postingId) ||
    !/^opp-[a-f0-9]{16}$/.test(opportunityId)
  ) {
    throw new Error(
      'Expected a registered source, vendor posting ID and canonical opportunity ID',
    );
  }
  if (revision !== undefined && !/^[a-f0-9]{64}$/.test(revision))
    throw new Error('Invalid approval revision');
  const expected = revision ? `and row->>'revision' = '${revision}'` : '';
  return `begin;
set local lock_timeout = '3s';
set local statement_timeout = '15s';
do $bind$
begin
  perform 1 from private.opportunity_source_pilot where source_id = '${source}' for update;
  insert into private.opportunity_source_links (source_id, posting_id, opportunity_id)
  select source.source_id, '${postingId}', review.id
  from private.opportunity_source_pilot as source
  cross join lateral jsonb_array_elements(source.state->'observations') as row
  join private.opportunity_reviews as review on review.id = '${opportunityId}'
  where source.source_id = '${source}' and row->'posting'->>'id' = '${postingId}'
    ${expected} and row->>'status' = 'active' and review.publishable and review.source_job_id = '${postingId}'
    and row->'eligibilityReview'->>'sourceUrl' = review.record->>'sourceUrl'
    and row->'eligibilityReview'->>'applicationUrl' = review.record->>'applicationUrl'
    and (row->'eligibilityReview'->>'verifiedAt')::timestamptz > now() - interval '24 hours'
    and source.updated_at > now() - interval '24 hours'
    and source.state->>'error' is null;
  if not found then raise exception 'A fresh approved observation must match the canonical published opportunity'; end if;
  update private.opportunity_source_pilot set state = state, version = version + 1 where source_id = '${source}';
end
$bind$;
commit;`;
}

export function writeSourceSql(
  source: SourceId,
  version: number,
  state: SourceState,
  requireWrite = false,
) {
  if (!Number.isSafeInteger(version) || version < 0)
    throw new Error('Invalid source version');
  const body = literal(JSON.stringify(state));
  const table = 'private.opportunity_source_pilot';
  const sourceId = literal(source);
  const statement =
    version === 0
      ? `insert into ${table} (source_id, version, state) select ${sourceId}, 1, compact.state from compact on conflict do nothing returning version`
      : `update ${table} set version = version + 1, state = compact.state, updated_at = now() from compact where source_id = ${sourceId} and version = ${version} returning version`;
  // Save the current state and its audit events in the same compare-and-swap statement.
  return `set standard_conforming_strings = on;
set lock_timeout = '3s';
set statement_timeout = '15s';
with input as (select ${body}::jsonb as state),
observations as (select row from input, jsonb_array_elements(state->'observations') as row),
compact as (
  select jsonb_set(state, '{observations}', (select coalesce(jsonb_agg((row - 'history') || '{"history":[]}'::jsonb), '[]'::jsonb) from observations)) as state from input
),
written as (${statement}),
events as (
  select row->'posting'->>'id' as posting_id, 'revision' as kind, event->>'at' as event_at, event as detail
  from observations, jsonb_array_elements(row->'history') as event
  union all
  select row->'posting'->>'id', 'lifecycle', row->'lifecycleDecision'->>'at', row->'lifecycleDecision'
  from observations where row ? 'lifecycleDecision'
  union all
  select row->'posting'->>'id', 'eligibility', row->'eligibilityReview'->>'verifiedAt', row->'eligibilityReview'
  from observations where row ? 'eligibilityReview'
  union all
  select item->>'postingId', 'verification', state->>'lastRun', item
  from input, jsonb_each(state->'rechecks') as checks(record_id,item)
  where state ? 'lastRun'
  union all
  select '', 'run', state->>'lastRun', jsonb_build_object('lastSuccess',state->>'lastSuccess','error',state->>'error')
  from input where state ? 'lastRun'
),
logged as (
  insert into private.opportunity_source_audit (source_id, posting_id, event_type, event_at, detail)
  select ${sourceId}, posting_id, kind, event_at::timestamptz, detail
  from events cross join written
  on conflict do nothing
)
${requireWrite ? 'select private.require_catalogue_rows(count(*),1) from written' : 'select version from written'};`;
}
