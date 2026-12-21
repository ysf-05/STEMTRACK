import { reviewSnapshotReader } from './review-snapshot.mjs';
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
async function verifyApplicationRoute(key, posting, detail) {
  const provider = sources[key].provider;
  const url = new URL(posting.applicationUrl);
  if (provider === 'pinpoint' || provider === 'teamtailor') {
    // Pinpoint's form may reject HEAD. Confirm the actual vacancy-specific form with GET.
    const response = await fetch(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) throw Error('application check');
    const html = await response.text();
    const applicationPath =
      provider === 'teamtailor'
        ? url.pathname
        : url.pathname.replace(/\/new$/, '');
    if (
      !/<form[\s>]/i.test(html) ||
      !/type=["']email["']/i.test(html) ||
      !html.includes(applicationPath)
    )
      throw Error('public application form missing');
    return;
  }
  const response = await fetch(url, {
    method: 'HEAD',
    redirect: 'manual',
    signal: AbortSignal.timeout(6000),
  });
  if (response.ok) return;
  const redirect = response.headers.get('location');
  if (provider === 'smartrecruiters' && response.status === 302 && redirect) {
    const target = new URL(redirect, url);
    const expected =
      '/oneclick-ui/company/' +
      sources[key].board +
      '/publication/' +
      detail.uuid;
    if (
      target.origin === 'https://jobs.smartrecruiters.com' &&
      target.pathname.toLowerCase() === expected.toLowerCase()
    ) {
      const form = await fetch(target, {
        redirect: 'error',
        signal: AbortSignal.timeout(8_000),
      });
      if (form.ok) return;
    }
  }
  throw Error('application check');
}
async function publicRows() {
  return (
    await db.query('select public.stemtrack_public_opportunities() as records')
  ).rows[0].records;
}
if (hosted || mode === 'sync') {
  if (!hosted && target !== 'local')
    throw Error('Use sync local [source keys or all]');
  if (
    new Set(requestedSources).size !== requestedSources.length ||
    (requestedSources.length > 1 && requestedSources.includes('all')) ||
    requestedSources.some(
      (key) => key !== 'all' && !Object.hasOwn(sources, key),
    )
  )
    throw Error('Choose all or a list of distinct registered source keys');
  const boards =
    requestedSources.length && requestedSources[0] !== 'all'
      ? requestedSources
      : Object.keys(sources);
  try {
    if (hosted) {
      const {
        rows: [schema],
      } = await db.query(
        "select to_regclass('private.opportunity_source_pilot') is not null as pilot, to_regclass('private.opportunity_source_audit') is not null as audit, to_regclass('private.opportunity_source_links') is not null as links, to_regclass('public.opportunity_source_availability') is not null as availability, to_regclass('private.opportunity_catalogue_health') is not null as health, to_regclass('private.opportunity_catalogue_sync_lease') is not null as lease, to_regprocedure('public.stemtrack_catalogue_health()') is not null as health_rpc",
      );
      if (
        !schema?.pilot ||
        !schema.audit ||
        !schema.links ||
        !schema.availability ||
        !schema.health ||
        !schema.lease ||
        !schema.health_rpc
      )
        throw Error(
          'Selected project needs the versioned source lifecycle and catalogue health schema before a catalogue run',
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

async function syncBoards(keys) {
  const readReviews = reviewSnapshotReader(db);
  const started = new Date().toISOString();
  const allSources = Object.keys(sources);
  const full = keys.length === allSources.length;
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
  for (const key of keys) {
    try {
      await collectSmartDetails([key]);
      successful += await importBoards([key], false, readReviews);
    } catch (error) {
      process.exitCode = 1;
      console.log(JSON.stringify({ source: key, error: error.message }));
    }
  }
  const heartbeat = syncHeartbeatSql({
    environment: hosted ? target : 'staging',
    started,
    attempted: new Date().toISOString(),
    registered: allSources.length,
    successful,
    full,
  });
  if (heartbeat) await db.exec(heartbeat);
  console.log(
    JSON.stringify({
      event: 'run',
      planned: keys.length,
      successful,
      failed: keys.length - successful,
    }),
  );
  if (successful !== keys.length) process.exitCode = 1;
  await reportCatalogue();
}

async function importBoards(
  keys,
  summarize = true,
  readReviews = reviewSnapshotReader(db),
) {
  let successful = 0;
  for (const key of keys) {
    if (!Object.hasOwn(sources, key)) throw Error('Unknown source');
    const file = directory + '/' + key + '.json';
    const snap = await json(file);
    if (Date.now() - Date.parse(snap.collectedAt) > 3600000) {
      console.log(
        JSON.stringify({ source: key, error: 'Source snapshot expired' }),
      );
      continue;
    }
    const saved = (
      await db.query(
        'select state,version from private.opportunity_source_pilot where source_id=$1',
        [key],
      )
    ).rows[0];

    const reconciled = reconcileSource(
      saved?.state ?? { observations: [] },
      snap,
    );
    const state = reconciled.error
      ? reconciled
      : expireReviewed(
          await confirmMissingPostings(reconciled, key),
          new Date().toISOString(),
        );
    const existing = (
      await db.query(
        'select posting_id, record from private.opportunity_source_links join private.opportunity_reviews on id=opportunity_id where source_id=$1',
        [key],
      )
    ).rows;
    const bound = new Map(
      existing.map((item) => [item.posting_id, item.record]),
    );
    const platform =
      sources[key].provider + '-' + sources[key].board.toLowerCase();
    const unlinked = (
      await db.query(
        "select id, record from private.opportunity_reviews where publishable and record->>'sourcePlatform'=$1 and not exists (select 1 from private.opportunity_source_links where opportunity_id=id)",
        [platform],
      )
    ).rows;
    const adoptable = new Map(
      unlinked.map((item) => [item.record.sourceJobId, item]),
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
    for (const row of state.observations) {
      if (
        row.missingSince ||
        state.error ||
        ['closed', 'archived', 'held'].includes(row.status)
      )
        continue;
      const published = bound.get(row.posting.id);
      const path = directory + '/' + key + '-' + row.posting.id + '.json';
      try {
        if ((await stat(path)).mtimeMs < Date.parse(snap.collectedAt))
          throw Error('detail unavailable');
        const detail = await json(path);
        inspected.add(row.posting.id);
        const hash = createHash('sha256')
          .update(JSON.stringify(detail.inline ?? detail.jobAd.sections))
          .digest('hex');
        const updated = {
          ...row,
          status: 'pending verification',
          posting: { ...row.posting, descriptionDigest: hash },
        };
        const { row: approved, copy } = classifyDetail(
          key,
          updated,
          detail,
          new Date().toISOString(),
        );
        await verifyApplicationRoute(key, approved.posting, detail);
        count('applicationLinksVerified');
        const requisition =
          detail.refNumber ?? (detail.inline && approved.posting.id);
        if (!requisition || reqNumbers.has(requisition))
          throw Error('duplicate requisition');
        reqNumbers.add(requisition);
        const candidate = sourceCandidate(key, approved, copy);
        const original = adoptable.get(row.posting.id);
        if (
          !published &&
          original &&
          [
            'id',
            'sourceUrl',
            'applicationUrl',
            'title',
            'educationStages',
            'deadline',
            'opportunityType',
          ].every(
            (field) =>
              JSON.stringify(candidate.record[field]) ===
              JSON.stringify(original.record[field]),
          )
        ) {
          Object.assign(row, {
            eligibilityReview: approved.eligibilityReview,
            detailDigest: hash,
            status: 'active',
          });
          adoptions.push([key, row.posting.id, original.id]);
          continue;
        }
        if (published) {
          if (published.sourceJobId !== row.posting.id)
            throw Error('bound posting identity mismatch');
          const unchanged = prior.get(row.posting.id)?.detailDigest === hash;
          const refresh =
            sources[key].provider === 'teamtailor' && !unchanged
              ? null
              : prepareSourceRefresh(published, candidate.record, unchanged);
          if (!refresh) {
            row.status = 'pending verification';
            count('changed public facts held');
            continue;
          }
          refreshes.push({ previous: published, refresh });
          Object.assign(row, {
            eligibilityReview: approved.eligibilityReview,
            detailDigest: hash,
            status: 'active',
          });
          count('existing verified');
          continue;
        }
        Object.assign(row, {
          eligibilityReview: approved.eligibilityReview,
          detailDigest: hash,
          status: 'active',
        });
        candidates.push({ candidate, row });
      } catch (e) {
        if (
          published &&
          [
            'commercial role review',
            'policy or intake review',
            'qualification review',
            'technical duties review',
            'programme review',
          ].includes(e.message)
        ) {
          row.status = 'pending verification';
        }
        if (published && prior.has(row.posting.id))
          row.lastSeen = prior.get(row.posting.id).lastSeen;
        if (e.code !== 'ENOENT') count(e.message);
        else if (published) count('bound detail unavailable');
      }
    }
    const write = await db.exec(
      writeSourceSql(key, saved?.version ?? 0, state),
    );
    const updated = write.at(-1)?.rows[0];
    if (!updated)
      throw Error('Concurrent source update; the next run can retry');
    report.lastSuccessfulRefresh = state.lastSuccess ?? null;
    report.held = state.observations.filter(
      (row) =>
        row.status === 'pending verification' &&
        (inspected.has(row.posting.id) || bound.has(row.posting.id)),
    ).length;
    report.retired = state.observations.filter(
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
      const result = await db.exec(`with updated as (
        update private.opportunity_reviews as review
        set record=change.record,public_record=change.projection
        from jsonb_to_recordset(${rows}::jsonb)
          as change(id text, previous jsonb, record jsonb, projection jsonb)
        where review.id=change.id and review.record=change.previous returning review.id
      ) select count(*)::int as updated from updated;`);
      const outcome = result.at(-1)?.rows[0];
      if (Number(outcome?.updated ?? outcome?.value) !== refreshes.length)
        throw Error('Concurrent catalogue refresh');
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
      await db.exec('begin;\n' + linksSql(adoptions) + 'commit;\n');
      report.adopted = adoptions.length;
    }
    for (let i = 0; i < candidates.length; i += 20) {
      const chunk = candidates.slice(i, i + 20);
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
    if (snap.complete && !state.error && state.lastRun === snap.collectedAt)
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
