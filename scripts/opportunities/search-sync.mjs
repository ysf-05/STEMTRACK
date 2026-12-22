import { writeFile } from 'node:fs/promises';
import { collectWorkday, workdaySites } from './workday-feed.ts';
import { employerLinksBoard } from './local-additions.mjs';
import { mergeObservations } from './source-pilot.ts';

// These four employers linked directly to these exact tenants on inspection.
// Require the link to still exist on each run. Never enumerate guessed tenants.
export const searchBoards = [
  'airbus',
  'johnson-matthey',
  'stryker',
  'biogen-workday',
];
export function dueSearchBoards(now = Date.now()) {
  const parity = Math.floor(now / 86400000) % 2;
  return searchBoards.filter((_, i) => i % 2 === parity);
}

// Reconcile positive observations only. Search and result caps cannot signal absence.
// This source never enters the complete-board heartbeat or the missing-job detector.
export function reconcileSearch(previous, snapshot) {
  if (
    snapshot.scope !== 'search' ||
    snapshot.complete !== false ||
    !searchBoards.includes(snapshot.source)
  )
    throw Error('Invalid search scope');
  const lastRun = snapshot.collectedAt;
  if (previous.lastRun && Date.parse(previous.lastRun) >= Date.parse(lastRun))
    return previous;
  if (snapshot.error)
    return { ...previous, lastRun, error: 'Workday search incomplete' };
  const incoming = new Map(
    snapshot.postings.map((posting) => [posting.id, posting]),
  );
  if (incoming.size !== snapshot.postings.length)
    throw Error('Duplicate search observation');
  const known = new Map(
    previous.observations.map((row) => [row.posting.id, row]),
  );
  mergeObservations(known, incoming, lastRun);
  return {
    scope: 'search',
    observations: [...known.values()],
    lastRun,
    lastSuccess: lastRun,
  };
}

export async function collectSearch(
  key,
  monitored,
  directory,
  fetcher = fetch,
  batch,
) {
  if (!searchBoards.includes(key)) throw Error('Employer search not enabled');
  const site = workdaySites[key];
  const origin = 'https://' + site.host + '.myworkdayjobs.com';
  const snapshotFailure = {
    source: key,
    scope: 'search',
    complete: false,
    postings: [],
    collectedAt: new Date().toISOString(),
  };
  let snapshot;
  try {
    const options = () => ({
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    const home = await fetcher(site.homepage, options());
    if (!home.ok || !employerLinksBoard(await home.text(), site))
      throw Error('Employer board link unconfirmed');
    const robots = await fetcher(origin + '/robots.txt', options());
    // Conservative allowlist for the reviewed policies. Recheck changes manually.
    const policy = robots.ok ? await robots.text() : '';
    if (
      !policy.includes('Allow: /' + site.site + '/') ||
      !policy.includes('User-agent: *') ||
      policy
        .split(/\r?\n/)
        .some(
          (line) =>
            /^\s*disallow\s*:/i.test(line) &&
            !/^Disallow: \/(refreshFacet|Airbus_Specific)\/\s*$/.test(line),
        )
    )
      throw Error('Employer policy requires review');
    const links = monitored
      .filter((x) => x.availability !== 'closed')
      .map((x) => x.record.sourceUrl);
    const result = await collectWorkday(key, fetcher, site, links);
    snapshot = result.snapshot;
    if (batch) batch.details = result.details;
    if (!batch?.memoryOnly)
      for (const [id, detail] of result.details)
        await writeFile(
          directory + '/' + key + '-' + id + '.json',
          JSON.stringify(detail),
        );
  } catch (error) {
    snapshot = { ...snapshotFailure, error: error.message };
  }
  if (batch) batch.snapshot = snapshot;
  if (!batch?.memoryOnly)
    await writeFile(directory + '/' + key + '.json', JSON.stringify(snapshot));
  console.log(
    JSON.stringify({
      event: 'feed',
      method: 'employer-search',
      source: key,
      complete: false,
      detected: snapshot.matched ?? 0,
      raw: snapshot.postings.length,
      detailCandidates: snapshot.postings.length,
      detailRetrieved: snapshot.postings.length,
      earlyCareerCandidates: snapshot.matched ?? 0,
      undergraduateSignals: snapshot.postings.filter(
        (p) => p.triage?.reason === 'priority-university-review',
      ).length,
      error: snapshot.error,
    }),
  );
}
