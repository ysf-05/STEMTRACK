import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import {
  approveObservation,
  collectSource,
  confirmMissingPostings,
  expireReviewed,
  reconcileSource,
  reviewClosure,
  sources,
  type SourceId,
  type SourceState,
} from './source-pilot.ts';
import {
  assertStagingConnection,
  bindSourceSql,
  readSourceSql,
  stagingProject,
  writeSourceSql,
} from './source-pilot-store.ts';

import { prepareSourcePromotion } from './source-promotion.ts';
import { sourceOrder } from './employer-sources.ts';

const [mode, sourceArg, id, action, evidence] = process.argv.slice(2);
const isSync = mode === 'dry-run' || mode === 'staging';
if (
  !sourceArg ||
  (!Object.hasOwn(sources, sourceArg) && !(isSync && sourceArg === 'all')) ||
  ![
    'dry-run',
    'staging',
    'queue',
    'review',
    'approve',
    'expire',
    'bind',
    'promote',
    'rehearse',
  ].includes(mode)
) {
  throw new Error(
    'Usage: source-pilot-cli.ts <dry-run|staging|queue|review|approve|expire|bind|promote|rehearse> <all|source ID> [posting ID] [decision or review JSON path] [evidence]',
  );
}
function sql(statement: string) {
  const connection = assertStagingConnection(
    process.env.STEMTRACK_STAGING_DATABASE_URL ?? '',
  );
  // Keep the connection string out of process arguments and tool output.
  const result = spawnSync('psql', ['-X', '-qAt', '-v', 'ON_ERROR_STOP=1'], {
    env: {
      NODE_ENV: process.env.NODE_ENV,
      PATH: process.env.PATH,
      PGDATABASE: connection,
      PGSSLROOTCERT: process.env.PGSSLROOTCERT ?? 'system',
    },
    input: statement + '\n',
    encoding: 'utf8',
    timeout: 25_000,
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error || result.status !== 0)
    throw new Error(
      'Staging SQL failed. Check psql, the staging TLS certificate and pilot table.',
    );
  return result.stdout.trim();
}

const empty = (): SourceState => ({ observations: [] });
async function run(source: SourceId) {
  if (mode === 'bind') {
    if (!id || !action)
      throw new Error(
        'Specify the vendor posting ID and canonical opportunity ID',
      );
    sql(bindSourceSql(source, id, action));
    console.log(
      JSON.stringify({ source, id, opportunityId: action, linked: true }),
    );
    return;
  }
  const current: { version: number; state: SourceState } =
    mode === 'dry-run'
      ? { version: 0, state: empty() }
      : JSON.parse(
          sql(readSourceSql(source)) ||
            JSON.stringify({ version: 0, state: empty() }),
        );

  function save(next: SourceState) {
    if (!sql(writeSourceSql(source, current.version, next)))
      throw new Error(
        'The source changed during this operation. Refresh before retrying.',
      );
  }

  if (mode === 'promote' || mode === 'rehearse') {
    const row = current.state.observations.find(
      (item) => item.posting.id === id,
    );
    if (!row || !action)
      throw new Error('Specify a reviewed posting ID and editorial JSON file');
    const rows = JSON.parse(
      sql(
        "select coalesce(jsonb_agg(jsonb_build_object('record',record,'public_record',public_record,'position',position)), '[]'::jsonb) from private.opportunity_reviews",
      ),
    );
    const catalogue = {
      projectId: stagingProject,
      capturedAt: new Date().toISOString(),
      rows,
    };
    const result = prepareSourcePromotion(
      catalogue,
      source,
      row,
      JSON.parse(readFileSync(action, 'utf8')),
      mode === 'promote',
    );
    sql(result.sql);
    console.log(
      JSON.stringify({
        source,
        id,
        opportunityId: result.id,
        committed: mode === 'promote',
      }),
    );
  } else if (mode === 'queue') {
    console.log(
      JSON.stringify(
        {
          source,
          lastSuccess: current.state.lastSuccess,
          error: current.state.error,
          observations: [...current.state.observations]
            .sort(
              (a, b) =>
                (b.posting.triage?.priority ?? 0) -
                (a.posting.triage?.priority ?? 0),
            )
            .map(({ posting, status, needsClosureCheck }) => ({
              id: posting.id,
              title: posting.title,
              location: posting.location,
              sourceUrl: posting.sourceUrl,
              applicationUrl: posting.applicationUrl,
              triage: posting.triage,
              status,
              needsClosureCheck,
            })),
        },
        null,
        2,
      ),
    );
  } else if (mode === 'expire') {
    const next = expireReviewed(current.state, new Date().toISOString());
    if (next !== current.state) save(next);
  } else if (mode === 'review' || mode === 'approve') {
    const row = current.state.observations.find(
      (item) => item.posting.id === id,
    );
    if (!row) throw new Error('Posting not found in the staging queue');
    if (!action)
      throw new Error('Specify a review JSON file or lifecycle decision');
    const now = new Date().toISOString();
    const reviewed =
      mode === 'approve'
        ? approveObservation(row, JSON.parse(readFileSync(action, 'utf8')), now)
        : action === 'explicit-closure' ||
            action === 'absence-confirmed' ||
            action === 'restore' ||
            action === 'hold' ||
            action === 'archive'
          ? reviewClosure(row, { kind: action, evidence: evidence ?? '' }, now)
          : (() => {
              throw new Error('Unknown lifecycle decision');
            })();
    save({
      ...current.state,
      observations: current.state.observations.map((item) =>
        item === row ? reviewed : item,
      ),
    });
    console.log(JSON.stringify({ source, id, status: reviewed.status }));
  } else {
    const snapshot = await collectSource(source);
    const reconciled = reconcileSource(current.state, snapshot);
    const next = expireReviewed(
      await confirmMissingPostings(reconciled, source),
      snapshot.collectedAt,
    );
    const triage = Object.groupBy(
      snapshot.postings,
      (posting) => posting.triage?.reason ?? 'review',
    );
    if (mode === 'staging' && next !== current.state) save(next);
    console.log(
      JSON.stringify({
        source,
        complete: snapshot.complete,
        observed: snapshot.postings.length,
        pending: next.observations.filter(
          (item) => item.status === 'pending verification',
        ).length,
        triage: Object.fromEntries(
          Object.entries(triage).map(([reason, rows]) => [
            reason,
            rows?.length ?? 0,
          ]),
        ),
        closureReview: next.observations.filter(
          (item) => item.needsClosureCheck,
        ).length,
        lastSuccess: next.lastSuccess,
        error: next.error,
      }),
    );
    if (next.error || !snapshot.complete) process.exitCode = 1;
  }
}

const selected = sourceArg === 'all' ? sourceOrder : [sourceArg as SourceId];
for (let start = 0; start < selected.length; start += 4) {
  await Promise.all(
    selected.slice(start, start + 4).map(async (source) => {
      try {
        await run(source);
      } catch (error) {
        process.exitCode = 1;
        console.error(
          JSON.stringify({
            source,
            error: error instanceof Error ? error.message : 'Source run failed',
          }),
        );
      }
    }),
  );
}
