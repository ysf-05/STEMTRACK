import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { approveObservation, collectSource, expireReviewed, reconcileSource, reviewClosure, sources, type SourceId, type SourceState } from './source-pilot.ts';
import { assertStagingConnection, readSourceSql, writeSourceSql } from './source-pilot-store.ts';

const [mode, sourceArg, id, action, evidence] = process.argv.slice(2);
if (!sourceArg || !Object.hasOwn(sources, sourceArg) || !['dry-run', 'staging', 'queue', 'review', 'approve', 'expire'].includes(mode)) {
  throw new Error('Usage: source-pilot-cli.ts <dry-run|staging|queue|review|approve|expire> <planet|cern> [posting ID] [decision or review JSON path] [evidence]');
}
const source = sourceArg as SourceId;

function sql(statement: string) {
  const connection = assertStagingConnection(process.env.STEMTRACK_STAGING_DATABASE_URL ?? '');
  // Keep the connection string out of process arguments and tool output.
  const result = spawnSync('psql', ['-X', '-qAt', '-v', 'ON_ERROR_STOP=1'], {
    env: { NODE_ENV: process.env.NODE_ENV, PATH: process.env.PATH, PGDATABASE: connection, PGSSLROOTCERT: process.env.PGSSLROOTCERT ?? 'system' }, input: statement + '\n', encoding: 'utf8',
    timeout: 25_000, maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error || result.status !== 0) throw new Error('Staging SQL failed. Check psql, the staging TLS certificate and pilot table.');
  return result.stdout.trim();
}

const empty = (): SourceState => ({ observations: [] });
const current: { version: number; state: SourceState } = mode === 'dry-run'
  ? { version: 0, state: empty() }
  : JSON.parse(sql(readSourceSql(source)) || JSON.stringify({ version: 0, state: empty() }));

function save(next: SourceState) {
  if (!sql(writeSourceSql(source, current.version, next))) throw new Error('The source changed during this operation. Refresh before retrying.');
}

if (mode === 'queue') {
  console.log(JSON.stringify({
    source, lastSuccess: current.state.lastSuccess, error: current.state.error,
    observations: current.state.observations.map(({ posting, status, needsClosureCheck }) =>
      ({ id: posting.id, title: posting.title, location: posting.location, sourceUrl: posting.sourceUrl, status, needsClosureCheck })),
  }, null, 2));
} else if (mode === 'expire') {
  const next = expireReviewed(current.state, new Date().toISOString());
  if (next !== current.state) save(next);
} else if (mode === 'review' || mode === 'approve') {
  const row = current.state.observations.find(item => item.posting.id === id);
  if (!row) throw new Error('Posting not found in the staging queue');
  if (!action) throw new Error('Specify a review JSON file or lifecycle decision');
  const now = new Date().toISOString();
  const reviewed = mode === 'approve'
    ? approveObservation(row, JSON.parse(readFileSync(action, 'utf8')), now)
    : action === 'explicit-closure' || action === 'absence-confirmed' || action === 'restore' || action === 'hold' || action === 'archive'
      ? reviewClosure(row, { kind: action, evidence: evidence ?? '' }, now)
      : (() => { throw new Error('Unknown lifecycle decision'); })();
  save({ ...current.state, observations: current.state.observations.map(item => item === row ? reviewed : item) });
  console.log(JSON.stringify({ source, id, status: reviewed.status }));
} else {
  const snapshot = await collectSource(source);
  const next = expireReviewed(reconcileSource(current.state, snapshot), snapshot.collectedAt);
  if (mode === 'staging' && next !== current.state) save(next);
  console.log(JSON.stringify({
    source, complete: snapshot.complete, observed: snapshot.postings.length,
    pending: next.observations.filter(item => item.status === 'pending verification').length,
    closureReview: next.observations.filter(item => item.needsClosureCheck).length,
    lastSuccess: next.lastSuccess, error: next.error,
  }));
  if (next.error || !snapshot.complete) process.exitCode = 1;
}
