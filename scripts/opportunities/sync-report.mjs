import { readFile } from 'node:fs/promises';

const files = process.argv.slice(2);
if (!files.length)
  throw Error('Pass one or more sync NDJSON logs, oldest first');
const current = new Map();
const history = [];
for (const file of files) {
  const rows = (await readFile(file, 'utf8'))
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
  const feeds = rows.filter((row) => row.event === 'feed');
  for (const feed of feeds)
    current.set(feed.source, {
      lastSuccessfulRefresh: current.get(feed.source)?.lastSuccessfulRefresh,
      ...feed,
    });
  const outcomes = rows.filter((row) => row.source && !row.event);
  const started = rows.findLast((row) => row.event === 'run-start');
  const completed = rows.findLast((row) => row.event === 'run');
  for (const outcome of outcomes) {
    const previous = current.get(outcome.source);
    current.set(outcome.source, {
      ...previous,
      ...outcome,
      lastSuccessfulRefresh:
        outcome.lastSuccessfulRefresh ?? previous?.lastSuccessfulRefresh,
    });
  }
  const metadata = new Set([
    'source',
    'observed',
    'sourceClosures',
    'undergraduateAdditions',
    'monitored',
    'unconfirmed',
    'recheckHolds',
    'held',
    'retired',
    'added',
    'updated',
    'adopted',
    'lastSuccessfulRefresh',
    'error',
    'existing verified',
    'reviewed evidence matched',
    'applicationLinksVerified',
    'scheduledRechecks',
    'deadlineUpdates',
  ]);
  const reasons = {};
  for (const row of outcomes)
    for (const [key, value] of Object.entries(row))
      if (!metadata.has(key) && typeof value === 'number')
        reasons[key] = (reasons[key] ?? 0) + value;
  const methods = {};
  for (const feed of feeds) {
    const method = feed.method ?? 'general-ats';
    const group = (methods[method] ??= {
      discovered: 0,
      retrieved: 0,
      detailChecks: 0,
      trackedLookups: 0,
      detailDeferrals: 0,
      earlyCareer: 0,
      undergraduateSignals: 0,
      held: 0,
      scheduledRechecks: 0,
      confirmedApplications: 0,
      netNew: 0,
      undergraduateAdditions: 0,
      duplicates: 0,
    });
    const outcome = outcomes.find((row) => row.source === feed.source) ?? {};
    group.discovered += feed.detected ?? feed.raw;
    group.retrieved += feed.raw;
    group.trackedLookups += feed.exactChecks ?? 0;
    group.detailDeferrals += feed.blockedDetailsDeferred ?? 0;
    group.detailChecks += feed.detailRetrieved ?? feed.detailCandidates;
    group.earlyCareer += feed.earlyCareerCandidates ?? feed.detailCandidates;
    group.undergraduateSignals += feed.undergraduateSignals ?? 0;
    group.held += Math.max(
      0,
      (feed.detailRetrieved ?? feed.detailCandidates) -
        (outcome.added ?? 0) -
        (outcome.adopted ?? 0) -
        (outcome['existing verified'] ?? 0) -
        (outcome.scheduledRechecks ?? 0),
    );
    group.scheduledRechecks += outcome.scheduledRechecks ?? 0;
    group.confirmedApplications += outcome.applicationLinksVerified ?? 0;
    group.netNew += outcome.added ?? 0;
    group.undergraduateAdditions += outcome.undergraduateAdditions ?? 0;
    group.duplicates += Object.entries(outcome)
      .filter(([key]) => /duplicate/i.test(key))
      .reduce((sum, [, value]) => sum + (Number(value) || 0), 0);
  }
  for (const group of Object.values(methods))
    group.netNewPerDetail = group.detailChecks
      ? group.netNew / group.detailChecks
      : null;
  history.push({
    methods,
    curated: rows.findLast((row) => row.event === 'curated-rechecks') ?? null,
    file,
    full: started?.full ?? false,
    finished: Boolean(completed),
    quality: completed?.quality,
    databaseResultBytes: completed?.databaseResultBytes,
    databaseSizeBytes: completed?.databaseSizeBytes,
    stateSizeBytes: completed?.stateSizeBytes,
    databaseTempBytes: completed?.databaseTempBytes,
    intakeGuard: completed?.intakeGuard,
    deferredForBudget: completed?.deferredForBudget ?? 0,
    failedBoards: completed?.failedBoards ?? [],
    blockedDetailsDeferred: feeds.reduce(
      (sum, row) => sum + (row.blockedDetailsDeferred ?? 0),
      0,
    ),
    reviewedEvidenceMatched: outcomes.reduce(
      (sum, row) => sum + (row['reviewed evidence matched'] ?? 0),
      0,
    ),
    deferred: feeds.reduce((sum, row) => sum + (row.deferred ?? 0), 0),
    planned: started?.planned ?? completed?.planned ?? null,
    reached:
      completed?.successful ?? outcomes.filter((row) => !row.error).length,
    failed: completed?.failed ?? null,
    checked: feeds.length,
    complete: feeds.filter((feed) => feed.complete).length,
    raw: feeds.reduce((sum, feed) => sum + feed.raw, 0),
    detailCandidates: feeds.reduce(
      (sum, feed) => sum + feed.detailCandidates,
      0,
    ),
    published: outcomes.reduce((sum, row) => sum + (row.added ?? 0), 0),
    updated: outcomes.reduce((sum, row) => sum + (row.updated ?? 0), 0),
    held: outcomes.reduce((sum, row) => sum + (row.held ?? 0), 0),
    scheduledRechecks: outcomes.reduce(
      (sum, row) => sum + (row.scheduledRechecks ?? 0),
      0,
    ),
    monitored: outcomes.reduce((sum, row) => sum + (row.monitored ?? 0), 0),
    unconfirmed: outcomes.reduce((sum, row) => sum + (row.unconfirmed ?? 0), 0),
    recheckHolds: outcomes.reduce(
      (sum, row) => sum + (row.recheckHolds ?? 0),
      0,
    ),
    linked: outcomes.reduce((sum, row) => sum + (row.adopted ?? 0), 0),
    retired: outcomes.reduce((sum, row) => sum + (row.retired ?? 0), 0),
    largestRecheckBacklogs: outcomes
      .filter((row) => row.unconfirmed > 0)
      .sort((a, b) => b.unconfirmed - a.unconfirmed)
      .slice(0, 6)
      .map(({ source, unconfirmed }) => ({ source, unconfirmed })),
    reviewReasons: reasons,
    catalogue: rows.findLast((row) => Number.isInteger(row.active)) ?? null,
  });
}
console.log(
  JSON.stringify({ history, sources: [...current.values()] }, null, 2),
);
