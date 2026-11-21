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
    'held',
    'retired',
    'added',
    'adopted',
    'lastSuccessfulRefresh',
    'error',
    'existing verified',
  ]);
  const reasons = {};
  for (const row of outcomes)
    for (const [key, value] of Object.entries(row))
      if (!metadata.has(key) && typeof value === 'number')
        reasons[key] = (reasons[key] ?? 0) + value;
  history.push({
    file,
    checked: feeds.length,
    complete: feeds.filter((feed) => feed.complete).length,
    raw: feeds.reduce((sum, feed) => sum + feed.raw, 0),
    detailCandidates: feeds.reduce(
      (sum, feed) => sum + feed.detailCandidates,
      0,
    ),
    published: outcomes.reduce((sum, row) => sum + (row.added ?? 0), 0),
    linked: outcomes.reduce((sum, row) => sum + (row.adopted ?? 0), 0),
    retired: outcomes.reduce((sum, row) => sum + (row.retired ?? 0), 0),
    reviewReasons: reasons,
    catalogue: rows.findLast((row) => Number.isInteger(row.active)) ?? null,
  });
}
console.log(
  JSON.stringify({ history, sources: [...current.values()] }, null, 2),
);
