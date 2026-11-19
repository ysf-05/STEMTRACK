import type { SourceId, SourceState } from './source-pilot.ts';

export const stagingProject = 'fnadzysokkdvolnrnzbo';
const literal = (value: string) => "'" + value.replaceAll("'", "''") + "'";

export function assertStagingConnection(connection: string) {
  let url: URL;
  try { url = new URL(connection); } catch { throw new Error('Expected the STEMTRACK staging Postgres connection'); }
  const direct = url.hostname === `db.${stagingProject}.supabase.co` && url.username === 'postgres';
  const pooler = /^[a-z0-9-]+\.pooler\.supabase\.com$/.test(url.hostname) && url.username === `postgres.${stagingProject}`;
  if (!['postgresql:', 'postgres:'].includes(url.protocol) || (!direct && !pooler) ||
      url.pathname !== '/postgres' || [...url.searchParams.keys()].some(key => key !== 'sslmode')) {
    throw new Error('Expected the STEMTRACK staging Postgres connection');
  }
  url.searchParams.set('sslmode', 'verify-full');
  return url.href;
}

export function readSourceSql(source: SourceId) {
  return `select jsonb_build_object('version', version, 'state', state) from private.opportunity_source_pilot where source_id = ${literal(source)}`;
}

export function writeSourceSql(source: SourceId, version: number, state: SourceState) {
  if (!Number.isSafeInteger(version) || version < 0) throw new Error('Invalid source version');
  const body = literal(JSON.stringify(state));
  const table = 'private.opportunity_source_pilot';
  const statement = version === 0
    ? `insert into ${table} (source_id, version, state) values (${literal(source)}, 1, ${body}::jsonb) on conflict do nothing returning version`
    : `update ${table} set version = version + 1, state = ${body}::jsonb, updated_at = now() where source_id = ${literal(source)} and version = ${version} returning version`;
  return `set standard_conforming_strings = on;\nset lock_timeout = '3s';\nset statement_timeout = '15s';\n${statement};`;
}
