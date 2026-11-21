import { PGlite } from '@electric-sql/pglite';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import {
  confirmMissingPostings,
  expireReviewed,
  reconcileSource,
  sources,
} from './source-pilot.ts';
import { collectSmartDetails } from './collect-smart-details.mjs';
import { classifyDetail } from './smart-detail-review.mjs';
import { sourceCandidate } from './source-promotion.ts';
import { hostedCatalogue, sqlText } from './hosted-catalogue.mjs';
import { writeSourceSql, stagingProject } from './source-pilot-store.ts';
import {
  prepareOpportunityBatch,
  opportunityBatchSql,
} from './prompt-batch.ts';
import { databaseImportSql } from './database-import.ts';
import { createOpportunityRepository } from '../../lib/opportunities/repository.ts';
const directory = 'artifacts/backfill';
await mkdir(directory, { recursive: true });
const [mode, target, ...requestedSources] = process.argv.slice(2);
const hosted = mode === 'hosted-sync';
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
  await db.exec('commit');
}
function vacancyHref(detail) {
  return new URL(detail.postingUrl).href;
}
async function publicRows() {
  return (
    await db.query('select public.stemtrack_public_opportunities() as records')
  ).rows[0].records;
}
if (hosted || mode === 'sync') {
  if (!hosted && target !== 'local')
    throw Error('Use sync local [source keys or all]');
  const boards =
    requestedSources.length && requestedSources[0] !== 'all'
      ? requestedSources
      : Object.keys(sources);
  try {
    await syncBoards(boards);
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

async function syncBoards(keys) {
  for (const key of keys) {
    try {
      await collectSmartDetails([key]);
      await importBoards([key], false);
    } catch (error) {
      process.exitCode = 1;
      console.log(JSON.stringify({ source: key, error: error.message }));
    }
  }
  await reportCatalogue();
}

async function importBoards(keys, summarize = true) {
  for (const key of keys) {
    if (!Object.hasOwn(sources, key)) throw Error('Unknown source');
    const file = directory + '/' + key + '.json';
    const snap = await json(file);
    if (Date.now() - Date.parse(snap.collectedAt) > 3600000) {
      console.log(key, 'outdated');
      continue;
    }
    const saved = (
      await db.query(
        'select state,version from private.opportunity_source_pilot where source_id=$1',
        [key],
      )
    ).rows[0];

    const state = expireReviewed(
      await confirmMissingPostings(
        reconcileSource(saved?.state ?? { observations: [] }, snap),
        key,
      ),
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
        let response = await fetch(approved.posting.applicationUrl, {
          method: 'HEAD',
          redirect: 'manual',
          signal: AbortSignal.timeout(6000),
        });
        if (response.status === 302 && response.headers.has('location')) {
          const target = new URL(
            response.headers.get('location'),
            approved.posting.applicationUrl,
          );
          const expected =
            '/oneclick-ui/company/' +
            sources[key].board +
            '/publication/' +
            detail.uuid;
          if (
            target.origin === 'https://jobs.smartrecruiters.com' &&
            target.pathname.toLowerCase() === expected.toLowerCase()
          ) {
            response = await fetch(approved.posting.sourceUrl, {
              redirect: 'manual',
              signal: AbortSignal.timeout(8000),
            });
            const html = await response.text();
            if (
              !(
                html.includes(
                  'name="job-posting-id" content="' + detail.uuid + '"',
                ) ||
                html.includes(
                  'href="' + vacancyHref(detail) + '" rel="canonical"',
                )
              ) ||
              !html.includes('data-sr-track="apply"')
            )
              throw Error('public application control missing');
          }
        }
        if (!response.ok) throw Error('application check');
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
          const previousDigest = prior.get(row.posting.id)?.detailDigest;
          if (previousDigest && previousDigest !== hash) {
            row.status = 'pending verification';
            count('changed detail held');
            continue;
          }
          const keys = [
            'sourceUrl',
            'applicationUrl',
            'title',
            'locationDisplayText',
            'eligibilityNotes',
            'educationStages',
            'deadline',
            'opportunityType',
          ];
          if (
            keys.some(
              (key) =>
                JSON.stringify(candidate.record[key]) !==
                JSON.stringify(published[key]),
            )
          ) {
            row.status = 'pending verification';
            count('changed public facts held');
            continue;
          }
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
      (row) => row.status === 'pending verification',
    ).length;
    report.retired = state.observations.filter(
      (row) =>
        row.status === 'closed' &&
        prior.get(row.posting.id)?.status !== 'closed',
    ).length;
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
      const rows = (
        await db.query(
          'select record,public_record,position from private.opportunity_reviews',
        )
      ).rows;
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
    if (state.error) process.exitCode = 1;
  }
  if (summarize) await reportCatalogue();
}

async function reportCatalogue() {
  const current = createOpportunityRepository(await publicRows()).listCurrent();
  console.log(
    JSON.stringify({
      active: current.length,
      samples: current.slice(-3).map((x) => x.sourceUrl),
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
