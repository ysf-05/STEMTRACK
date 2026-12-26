import { reviewedRecheck } from './reviewed-recheck.mjs';
import {
  deferRejection,
  deferApplicationCheck,
  scanQuality,
  spillDelta,
  intakePressure,
} from './scan-efficiency.mjs';
import { checkCurated } from './curated-rechecks.mjs';
import { workdaySites } from './workday-feed.ts';
import {
  collectSearch,
  dueSearchBoards,
  reconcileSearch,
  searchBoards,
} from './search-sync.mjs';
import { verificationOutcomes } from './rechecks.mjs';
import { boardSnapshot, reviewSnapshotReader } from './review-snapshot.mjs';
import { PGlite } from '@electric-sql/pglite';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createHash, randomUUID } from 'node:crypto';
import {
  confirmMissingPostings,
  expireReviewed,
  reconcileSource,
  sources,
} from './source-pilot.ts';
import { verifyApplicationRoute } from './application-route.mjs';
import { collectSmartDetails } from './collect-smart-details.mjs';
import { classifyDetail } from './smart-detail-review.mjs';
import { prepareSourceRefresh } from './source-refresh.ts';
import { sourceCandidate } from './source-promotion.ts';
import { hostedCatalogue, sqlText } from './hosted-catalogue.mjs';
import { syncHeartbeatSql } from './sync-heartbeat.mjs';
import { writeSourceSql, stagingProject } from './source-pilot-store.ts';
import {
  prepareOpportunityBatch,
  opportunityBatchSql,
} from './prompt-batch.ts';
import { databaseImportSql } from './database-import.ts';
import { createOpportunityRepository } from '../../lib/opportunities/repository.ts';
const directory = process.env.STEMTRACK_SYNC_ARTIFACTS ?? 'artifacts/backfill';
await mkdir(directory, { recursive: true });
const [mode, target, ...requestedSources] = process.argv.slice(2);
const searchOnly =
  requestedSources.length === 1 &&
  ['search-due', 'search-all'].includes(requestedSources[0]);
const hosted = mode === 'hosted-sync' || mode === 'hosted-check';
const db = hosted
  ? hostedCatalogue(target, process.env.STEMTRACK_CATALOGUE_DATABASE_URL)
  : new PGlite(
      process.env.STEMTRACK_LOCAL_CATALOGUE_DIRECTORY ??
        directory + '/database',
    );
const projectId = db.projectId ?? stagingProject;
const json = async (path) => JSON.parse(await readFile(path, 'utf8'));
if (
  !hosted &&
  !(await db.query("select to_regclass('private.opportunity_reviews') as t"))
    .rows[0].t
) {
  await db.exec(
    'begin; create role anon; create role authenticated; create role service_role bypassrls; grant usage on schema public to anon, authenticated;',
  );
  await db.exec(
    await readFile(
      'supabase/migrations/20260915000000_opportunities_v1.sql',
      'utf8',
    ),
  );
  await db.exec(
    databaseImportSql(
      (await json('data/generated/opportunities.json')).records,
    ),
  );
  await db.exec(await readFile('supabase/stemtrack-source-pilot.sql', 'utf8'));
  await db.exec(
    await readFile('supabase/stemtrack-source-availability.sql', 'utf8'),
  );
  await db.exec(
    await readFile('supabase/stemtrack-catalogue-health.sql', 'utf8'),
  );
  await db.exec('commit');
}
if (!hosted && mode !== 'serve') {
  await db.exec(await readFile('supabase/stemtrack-rechecks.sql', 'utf8'));
}
async function publicRows() {
  return (
    await db.query('select public.stemtrack_public_opportunities() as records')
  ).rows[0].records;
}
if (
  hosted &&
  searchOnly &&
  target === 'production' &&
  process.env.SEARCH_ENABLED !== 'true'
)
  throw Error('Production employer searches are disabled');
if (hosted || mode === 'sync') {
  if (!hosted && target !== 'local')
    throw Error('Use sync local [source keys or all]');
  if (
    new Set(requestedSources).size !== requestedSources.length ||
    (requestedSources.length > 1 && requestedSources.includes('all')) ||
    requestedSources.some(
      (key) => !searchOnly && key !== 'all' && !Object.hasOwn(sources, key),
    )
  )
    throw Error('Choose all or a list of distinct registered source keys');
  const boards = searchOnly
    ? requestedSources[0] === 'search-all'
      ? searchBoards
      : dueSearchBoards()
    : requestedSources.length && requestedSources[0] !== 'all'
      ? requestedSources
      : Object.keys(sources);
  try {
    if (hosted) {
      const {
        rows: [schema],
      } = await db.query(
        "select to_regclass('private.opportunity_source_pilot') is not null as pilot, to_regclass('private.opportunity_source_audit') is not null as audit, to_regclass('private.opportunity_source_links') is not null as links, to_regclass('public.opportunity_source_availability') is not null as availability, to_regclass('private.opportunity_catalogue_health') is not null as health, to_regclass('private.opportunity_catalogue_sync_lease') is not null as lease, to_regprocedure('public.stemtrack_catalogue_health()') is not null as health_rpc, to_regprocedure('private.require_catalogue_rows(bigint,bigint)') is not null and (select count(*)=2 from information_schema.columns where table_schema='public' and table_name='opportunity_source_availability' and column_name in ('warning_since','first_failure_at')) as rechecks",
      );
      if (
        !schema?.pilot ||
        !schema.audit ||
        !schema.links ||
        !schema.availability ||
        !schema.health ||
        !schema.lease ||
        !schema.rechecks ||
        !schema.health_rpc
      )
        throw Error(
          'Selected project needs the versioned source lifecycle, rechecks and catalogue health schema before a catalogue run',
        );
    }
    if (mode === 'hosted-check')
      console.log(
        JSON.stringify({
          event: 'preflight',
          environment: target,
          schemaReady: true,
        }),
      );
    else if (hosted) await syncWithLease(boards);
    else await syncBoards(boards);
  } finally {
    await db.close();
  }
} else if (mode === 'serve') {
  createServer(async (req, res) => {
    if (
      req.url !== '/rest/v1/rpc/stemtrack_public_opportunities' ||
      req.method !== 'POST'
    ) {
      res.writeHead(404).end();
      return;
    }
    try {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(await publicRows()));
    } catch {
      res.writeHead(503).end();
    }
  }).listen(55434, '127.0.0.1', () =>
    console.log('Serving durable catalogue on loopback port 55434'),
  );
  if (process.argv.includes('--refresh-daily')) {
    const boards = Object.keys(sources);
    async function refresh() {
      try {
        await syncBoards(boards);
      } finally {
        setTimeout(refresh, 86_400_000);
      }
    }
    setTimeout(refresh, 86_400_000);
    console.log('Daily local catalogue refresh enabled');
  }
} else if (process.argv[2] === 'reviewed-batch') {
  try {
    const input = await json(process.argv[3]);
    const rows = (
      await db.query(
        'select record,public_record,position from private.opportunity_reviews',
      )
    ).rows;
    const batch = prepareOpportunityBatch(
      { rows, projectId: stagingProject, capturedAt: new Date().toISOString() },
      input,
    );
    if (batch.accepted.length) {
      await db.exec(opportunityBatchSql(batch));
      await db.exec(opportunityBatchSql(batch, true));
    }
    console.log(JSON.stringify(batch.report));
  } finally {
    await db.close();
  }
} else {
  try {
    await importBoards(process.argv.slice(2));
  } finally {
    await db.close();
  }
}

async function syncWithLease(keys) {
  const environment = sqlText(target);
  const token = sqlText(randomUUID());
  const result =
    await db.exec(`insert into private.opportunity_catalogue_sync_lease
    values (${environment}, ${token}, clock_timestamp() + interval '2 hours')
    on conflict (environment) do update set token=excluded.token, expires_at=excluded.expires_at
    where opportunity_catalogue_sync_lease.expires_at < clock_timestamp()
    returning token;`);
  if (!result[0].rows.length)
    throw Error('A hosted catalogue sync already holds the database lease');
  try {
    await syncBoards(keys);
  } finally {
    await db.exec(`delete from private.opportunity_catalogue_sync_lease
      where environment=${environment} and token=${token};`);
  }
}

async function databaseUsage() {
  if (!hosted) return null;
  return (
    await db.query(`
    select pg_database_size(current_database()) as size,
      pg_total_relation_size('private.opportunity_source_pilot') as state_bytes,
      temp_bytes as temp, stats_reset as reset
    from pg_stat_database where datname=current_database()`)
  ).rows[0];
}

async function syncBoards(keys) {
  const startingUsage = await databaseUsage();
  const budget = { reason: null, deferred: 0 };

  const readReviews = reviewSnapshotReader(db);
  const started = new Date().toISOString();
  const allSources = Object.keys(sources);
  const full = !searchOnly && keys.length === allSources.length;
  console.log(
    JSON.stringify({
      event: 'run-start',
      environment: hosted ? target : 'local',
      full,
      planned: keys.length,
      registered: allSources.length,
    }),
  );
  let successful = 0;
  const errors = [];
  for (const key of keys) {
    const batch = { details: new Map(), memoryOnly: hosted };
    try {
      const { saved, monitored, usage } = await readBoard(key);
      if (hosted)
        budget.reason ??= intakePressure(startingUsage, usage, db.readBytes);
      if (searchOnly)
        await collectSearch(key, monitored, directory, fetch, batch);
      else
        await collectSmartDetails(
          [key],
          new Set(
            monitored
              .filter((x) => x.availability !== 'closed')
              .map((x) => x.record.sourceJobId),
          ),
          saved?.state.observations,
          batch,
        );
      successful += await importBoards([key], false, readReviews, {
        batch,
        saved,
        monitored,
        errors,
        budget,
      });
    } catch (error) {
      errors.push({ source: key, reason: error.message });
      console.log(JSON.stringify({ source: key, error: error.message }));
    } finally {
      if (batch.feed) console.log(JSON.stringify(batch.feed));
    }
  }
  if (full) {
    const result = await checkCurated(db);
    console.log(JSON.stringify({ event: 'curated-rechecks', ...result }));
  }
  const quality = scanQuality({
    full,
    planned: keys.length,
    reached: successful,
    errors,
  });
  await reportCatalogue();
  const usage = await databaseUsage();
  const heartbeat = syncHeartbeatSql({
    environment: hosted ? target : 'staging',
    started,
    attempted: new Date().toISOString(),
    registered: allSources.length,
    successful,
    full,
    completedNormally: quality !== 'failed' && budget.deferred === 0,
  });
  if (heartbeat) await db.exec(heartbeat);
  console.log(
    JSON.stringify({
      event: 'run',
      quality,
      databaseResultBytes: db.readBytes,
      databaseSizeBytes: usage?.size,
      databaseTempBytes: spillDelta(startingUsage, usage),
      intakeGuard: budget.reason,
      deferredForBudget: budget.deferred,
      stateSizeBytes: usage?.state_bytes,
      failedBoards: errors.map((x) => x.source),
      planned: keys.length,
      successful,
      failed: keys.length - successful,
    }),
  );
  if (quality === 'failed') process.exitCode = 1;
}

function readBoard(key) {
  const config = sources[key] ?? workdaySites[key];
  return boardSnapshot(
    db,
    key,
    config.provider + '-' + config.board.toLowerCase(),
  );
}

async function importBoards(
  keys,
  summarize = true,
  readReviews = reviewSnapshotReader(db),
  context,
) {
  let successful = 0;
  for (const key of keys) {
    if (
      !Object.hasOwn(sources, key) &&
      !(searchOnly && searchBoards.includes(key))
    )
      throw Error('Unknown source');
    const file = directory + '/' + key + '.json';
    const snap = context ? context.batch.snapshot : await json(file);
    if (
      snap.source !== key ||
      !Number.isFinite(Date.parse(snap.collectedAt)) ||
      Date.parse(snap.collectedAt) > Date.now() ||
      Date.now() - Date.parse(snap.collectedAt) > 3600000
    ) {
      console.log(
        JSON.stringify({ source: key, error: 'Source snapshot expired' }),
      );
      continue;
    }
    const { saved, monitored: existing } = context ?? (await readBoard(key));
    if (
      saved &&
      Date.parse(saved.state.lastRun) >= Date.parse(snap.collectedAt)
    )
      throw Error('Source snapshot already consumed');
    const known = new Map(
      existing.map((item) => [item.record.sourceJobId, item]),
    );
    const boardHealth = {};
    const outcomes = new Map();
    const previous = saved?.state ?? { observations: [] };
    const selected =
      snap.candidateIds && new Set([...snap.candidateIds, ...known.keys()]);
    const inspectedIds = snap.detailIds && new Set(snap.detailIds);
    const reconciled = searchOnly
      ? reconcileSearch(previous, snap)
      : reconcileSource(previous, snap, selected);
    if (reconciled.error)
      context?.errors.push({ source: key, reason: reconciled.error });
    const state = reconciled.error
      ? reconciled
      : expireReviewed(
          searchOnly
            ? reconciled
            : await confirmMissingPostings(
                reconciled,
                key,
                fetch,
                new Set(known.keys()),
              ),
          new Date().toISOString(),
        );
    const adoptions = [];
    const prior = new Map(
      saved?.state.observations.map((item) => [item.posting.id, item]),
    );
    const report = {
      observed: snap.postings.length,
      ...(state.error ? { error: state.error } : {}),
    };
    const candidates = [];
    const refreshes = [];
    const inspected = new Set();
    const count = (reason) => (report[reason] = (report[reason] ?? 0) + 1);
    const reqNumbers = new Set();
    const observed = new Set(snap.postings.map((p) => p.id));
    // Verify saved listings before new candidates, including on throttled boards.
    const priority = new Map(snap.detailIds?.map((id, index) => [id, index]));
    const priorityRows = [...state.observations].sort(
      (a, b) =>
        Number(known.has(b.posting.id)) - Number(known.has(a.posting.id)) ||
        (priority.get(a.posting.id) ?? Infinity) -
          (priority.get(b.posting.id) ?? Infinity),
    );
    for (const row of priorityRows) {
      const original = known.get(row.posting.id);
      const published = original?.record;
      if (original?.posting_id && original.posting_id !== row.posting.id)
        throw Error('Bound posting identity mismatch');
      if (published && !state.error) {
        if (
          ['closed', 'archived'].includes(row.status) &&
          (original.posting_id ||
            row.lifecycleDecision?.at === snap.collectedAt)
        )
          outcomes.set(row.posting.id, 'closed');
        if (row.status === 'held') outcomes.set(row.posting.id, 'review');
      }
      if (
        row.missingSince ||
        state.error ||
        ['closed', 'archived', 'held'].includes(row.status)
      )
        continue;
      if (original?.availability === 'closed') continue;
      // Files from a previous snapshot, including old Workday detail, cannot prove activity.
      if (!observed.has(row.posting.id)) continue;
      if (inspectedIds && !inspectedIds.has(row.posting.id)) continue;
      // Always verify existing listings, including closures. New prospects
      // can wait until the next run and must never acquire a rejection flag.
      if (!published && context?.budget?.reason) {
        context.budget.deferred++;
        continue;
      }
      delete row.rejectedAt;
      let checkingApplication = false;
      const path = directory + '/' + key + '-' + row.posting.id + '.json';
      try {
        // Hosted details are scoped to this source and invocation. Never fall
        // back to an older file when an employer detail request fails.
        let detail;
        if (context) {
          detail = context.batch.readDetail
            ? await context.batch.readDetail(row.posting.id, boardHealth)
            : context.batch.details.get(row.posting.id);
          if (!detail) throw Error('detail unavailable');
        } else {
          if ((await stat(path)).mtimeMs < Date.parse(snap.collectedAt))
            throw Error('detail unavailable');
          detail = await json(path);
        }
        inspected.add(row.posting.id);
        const hash = createHash('sha256')
          .update(JSON.stringify(detail.inline ?? detail.jobAd.sections))
          .digest('hex');
        if (
          context &&
          !searchOnly &&
          snap.complete &&
          detail.inline &&
          published &&
          deferApplicationCheck({
            provider: sources[key]?.provider,
            original,
            prior: prior.get(row.posting.id),
            row,
            previousCheck: previous.rechecks?.[published.id],
            hash,
            checkedAt: snap.collectedAt,
          })
        ) {
          reqNumbers.add(
            detail.inline.requisition_id ??
              detail.inline.internal_job_id ??
              row.posting.id,
          );
          outcomes.set(row.posting.id, 'scheduled');
          count('scheduledRechecks');
          continue;
        }
        const updated = {
          ...row,
          status: 'pending verification',
          posting: { ...row.posting, descriptionDigest: hash },
        };
        const checkedAt = new Date().toISOString();
        const reviewed =
          original?.availability !== 'review' &&
          reviewedRecheck(key, published, updated, detail.inline, checkedAt);
        const { row: approved, copy } = reviewed
          ? { row: reviewed }
          : classifyDetail(key, updated, detail, checkedAt, {
              allStages: true,
            });
        checkingApplication = true;
        await verifyApplicationRoute(key, approved.posting, detail, {
          boardHealth,
        });
        checkingApplication = false;
        count('applicationLinksVerified');
        const requisition =
          detail.refNumber ??
          detail.inline?.requisition_id ??
          detail.inline?.internal_job_id ??
          (detail.inline && approved.posting.id);
        if (!requisition || reqNumbers.has(requisition))
          throw Error('duplicate requisition');
        reqNumbers.add(requisition);
        const candidate = reviewed
          ? {
              record: {
                ...published,
                lastVerified: checkedAt.slice(0, 10),
                lastSeenAt: checkedAt,
                reviewedAt: checkedAt,
              },
            }
          : sourceCandidate(key, approved, copy);
        if (published) {
          const unchanged =
            original.posting_id &&
            prior.get(row.posting.id)?.detailDigest === hash;
          const refresh =
            sources[key]?.provider === 'teamtailor' &&
            original.posting_id &&
            !unchanged
              ? null
              : prepareSourceRefresh(published, candidate.record, unchanged);
          if (!refresh) {
            row.status = 'pending verification';
            outcomes.set(row.posting.id, 'review');
            count('changed public facts held');
            continue;
          }
          if (!original.posting_id)
            adoptions.push([key, row.posting.id, original.id]);
          outcomes.set(row.posting.id, 'verified');
          refreshes.push({ previous: published, refresh });
          Object.assign(row, {
            eligibilityReview: approved.eligibilityReview,
            detailDigest: hash,
            status: 'active',
          });
          if (reviewed) count('reviewed evidence matched');
          if (original.posting_id) count('existing verified');
          continue;
        }
        Object.assign(row, {
          eligibilityReview: approved.eligibilityReview,
          detailDigest: hash,
          status: 'active',
        });
        candidates.push({ candidate, row });
      } catch (e) {
        if (!published && !checkingApplication && deferRejection(e.message))
          row.rejectedAt = snap.collectedAt;
        if (
          published &&
          !checkingApplication &&
          e.code !== 'ENOENT' &&
          !['detail unavailable', 'application checks paused'].includes(
            e.message,
          )
        ) {
          row.status = 'pending verification';
          outcomes.set(
            row.posting.id,
            e.message === 'closed deadline'
              ? 'closed'
              : /^(finance-|excluded activity|below undergraduate degree level|experienced role|past intake review|future intake or talent pool|school or mixed route review)/.test(
                    e.message,
                  )
                ? 'review'
                : 'unconfirmed',
          );
        }
        if (published && prior.has(row.posting.id))
          row.lastSeen = prior.get(row.posting.id).lastSeen;
        if (e.code !== 'ENOENT') count(e.message);
        else if (published) count('bound detail unavailable');
      }
    }
    state.rechecks = verificationOutcomes(
      existing,
      saved?.state.rechecks,
      outcomes,
      snap.collectedAt,
    );
    report.monitored = known.size;
    report.unconfirmed = Object.values(state.rechecks).filter(
      (x) => x.status === 'unconfirmed',
    ).length;
    report.recheckHolds = Object.values(state.rechecks).filter(
      (x) => x.status === 'review',
    ).length;
    const updates = [writeSourceSql(key, saved?.version ?? 0, state, true)];
    report.lastSuccessfulRefresh = state.lastSuccess ?? null;
    report.held = state.observations.filter(
      (row) =>
        row.status === 'pending verification' &&
        (inspected.has(row.posting.id) || known.has(row.posting.id)),
    ).length;
    report.retired = existing.filter(
      ({ record, availability }) =>
        availability !== 'closed' &&
        outcomes.get(record.sourceJobId) === 'closed',
    ).length;
    report.sourceClosures = state.observations.filter(
      (row) =>
        row.status === 'closed' &&
        prior.get(row.posting.id)?.status !== 'closed',
    ).length;
    if (refreshes.length) {
      const changes = refreshes.map(({ previous, refresh }) => ({
        id: previous.id,
        previous,
        record: refresh.record,
        projection: refresh.public_record,
      }));
      const rows = sqlText(JSON.stringify(changes));
      updates.push(`with updated as (
        update private.opportunity_reviews as review
        set record=change.record,public_record=change.projection
        from jsonb_to_recordset(${rows}::jsonb)
          as change(id text, previous jsonb, record jsonb, projection jsonb)
        where review.id=change.id and review.record=change.previous returning review.id
      ) select private.require_catalogue_rows(count(*),${refreshes.length}) from updated;`);
      for (const { previous, refresh } of refreshes)
        if (previous.deadline !== refresh.record.deadline)
          count('deadlineUpdates');
      report.updated = refreshes.length;
    }
    const linksSql = (links) =>
      'insert into private.opportunity_source_links (source_id,posting_id,opportunity_id) values ' +
      links.map((link) => '(' + link.map(sqlText).join(',') + ')').join(',') +
      ';\n' +
      'update private.opportunity_source_pilot set state=state where source_id=' +
      sqlText(key) +
      ';\n';
    if (adoptions.length) {
      updates.push(linksSql(adoptions));
      report.adopted = adoptions.length;
    }
    // Commit verification dates, the availability projection and recovered links together.
    await db.exec(['begin;', ...updates, 'commit;'].join('\n'));
    for (let i = 0; i < candidates.length; i += 20) {
      const chunk = candidates.slice(i, i + 20);
      // Do not spend another full review snapshot on a subsequent chunk
      // when the first one has already consumed the run's result allowance.
      if (context?.budget && db.readBytes >= 20_000_000) {
        context.budget.reason = 'result volume';
        context.budget.deferred += candidates.length - i;
        break;
      }
      const rows = await readReviews();
      const batch = prepareOpportunityBatch(
        {
          rows,
          projectId,
          capturedAt: new Date().toISOString(),
        },
        {
          batchId: 'smart-' + key + '-' + i,
          candidates: chunk.map((x) => x.candidate),
        },
      );
      for (const skip of batch.report.skipped) count(skip.reason);
      report.held += batch.report.skipped.length;
      report.undergraduateAdditions =
        (report.undergraduateAdditions ?? 0) +
        batch.accepted.filter(({ record }) =>
          record.educationStages.includes('Undergraduate'),
        ).length;
      if (!batch.accepted.length) continue;
      const links = batch.accepted.map((x) => [
        key,
        x.record.sourceJobId,
        x.record.id,
      ]);
      await db.exec(
        opportunityBatchSql(batch, true).replace(
          /commit;\n$/,
          () => linksSql(links) + 'commit;\n',
        ),
      );
      report.added = (report.added ?? 0) + links.length;
    }
    console.log(JSON.stringify({ source: key, ...report }));
    if (
      (snap.complete || searchOnly) &&
      !state.error &&
      state.lastRun === snap.collectedAt
    )
      successful++;
  }
  if (summarize) await reportCatalogue();
  return successful;
}

async function reportCatalogue() {
  const current = createOpportunityRepository(await publicRows()).listCurrent();
  console.log(
    JSON.stringify({
      active: current.length,
      warnings: current.filter((x) => x.sourceAvailability === 'warning')
        .length,
      checkedWithinSevenDays: current.filter(
        (x) =>
          x.sourceAvailability !== 'warning' &&
          Date.now() - Date.parse(x.lastVerified) < 7 * 86400000,
      ).length,
      byCountry: counts('locationDetails'),
      byStage: counts('educationStages'),
      byIndustry: counts('industries'),
    }),
  );
  function counts(field) {
    const totals = {};
    for (const x of current)
      for (const value of new Set(
        (x[field] ?? []).map((v) => v.country ?? v),
      )) {
        const k = value.country ?? value;
        totals[k] = (totals[k] ?? 0) + 1;
      }
    return totals;
  }
}
