import { writeFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { sources, collectSource } from './source-pilot.ts';
import { companies } from '../../data/companies.ts';
import employers from './discovery-employers.json' with { type: 'json' };

const vendors = {
  'boards.greenhouse.io': 'greenhouse',
  'boards.eu.greenhouse.io': 'greenhouse',
  'job-boards.eu.greenhouse.io': 'greenhouse',
  'job-boards.greenhouse.io': 'greenhouse',
  'jobs.lever.co': 'lever',
  'jobs.ashbyhq.com': 'ashby',
  'jobs.smartrecruiters.com': 'smartrecruiters',
  'careers.smartrecruiters.com': 'smartrecruiters',
  'apply.workable.com': 'workable',
};

export function recruitmentLinks(html) {
  const found = new Map();
  for (const match of html.matchAll(
    /\b(?:href|src)\s*=\s*["'](https:\/\/[^"'\s<>]+)["']/gi,
  )) {
    let url;
    try {
      url = new URL(match[1].replaceAll('&amp;', '&'));
    } catch {
      continue;
    }
    const provider = Object.hasOwn(vendors, url.hostname)
      ? vendors[url.hostname]
      : url.hostname.endsWith('.myworkdayjobs.com')
        ? 'workday'
        : url.hostname.endsWith('.teamtailor.com')
          ? 'teamtailor'
          : url.hostname.endsWith('.pinpointhq.com')
            ? 'pinpoint'
            : undefined;
    if (!provider || url.username || url.password || url.port) continue;
    const segments = url.pathname.split('/').filter(Boolean);
    if (provider === 'workday' && /^[a-z]{2}-[A-Z]{2}$/i.test(segments[0]))
      segments.shift();
    const board =
      provider === 'workday'
        ? segments[0]
        : ['pinpoint', 'teamtailor'].includes(provider)
          ? url.hostname.split('.')[0]
          : url.pathname.split('/')[1];
    if (
      ['pinpoint', 'teamtailor'].includes(provider) &&
      ['app', 'www'].includes(board)
    )
      continue;
    if (provider === 'workable' && board === 'j') continue;
    if (
      Object.hasOwn(vendors, url.hostname) &&
      !/^[a-z][a-z0-9_-]{0,79}$/i.test(board ?? '')
    )
      continue;
    if (provider === 'workday' && !/^[a-z0-9_-]{1,80}$/i.test(board ?? ''))
      continue;
    const identity =
      provider === 'workday'
        ? url.hostname + '/' + board
        : Object.hasOwn(vendors, url.hostname)
          ? board.toLowerCase()
          : url.hostname;
    const key = provider + ':' + identity;
    if (!found.has(key))
      found.set(key, {
        provider,
        board: board ?? '',
        evidenceUrl: url.origin + url.pathname,
      });
  }
  return [...found.values()];
}

export async function discoverBoards(
  seeds,
  fetcher = fetch,
  pageFetcher = fetcher,
) {
  const queue = [];
  const checkedAt = new Date().toISOString();
  const known = new Map(
    Object.entries(sources).map(([id, source]) => [
      source.provider + ':' + source.board.toLowerCase(),
      { id, employer: source.employer },
    ]),
  );
  const checked = new Map();
  for (const seed of seeds) {
    try {
      const response = await pageFetcher(seed.homepage, {
        redirect: 'manual',
        signal: AbortSignal.timeout(10_000),
      });
      const location = response.headers.get('location');
      let boards;
      if (response.status >= 300 && response.status < 400 && location) {
        const target = new URL(location, seed.homepage);
        // The official employer's direct redirect is ownership evidence. The
        // feed adapter verifies the ATS separately with strict origin checks.
        const allowed =
          response.status === 301 ||
          response.status === 302 ||
          response.status === 307 ||
          response.status === 308;
        boards =
          allowed && !/["'<>\s]/.test(target.href)
            ? recruitmentLinks(`<a href="${target.href}">`)
            : [];
      } else {
        if (!response.ok)
          throw Error('Careers page returned HTTP ' + response.status);
        if (!response.headers.get('content-type')?.includes('text/html'))
          throw Error('Careers page is not HTML');
        const html = await response.text();
        if (html.length > 3_000_000)
          throw Error('Careers page exceeded size budget');
        boards = recruitmentLinks(html);
        // Some verified careers pages are themselves hosted by the ATS.
        if (boards.length === 0)
          boards = recruitmentLinks('<a href="' + seed.homepage + '">');
      }
      if (!boards.length)
        queue.push({ ...seed, status: 'no supported public link found' });
      for (const board of boards.slice(0, 12)) {
        const identity = board.provider + ':' + board.board.toLowerCase();
        const registered = known.get(identity);
        if (registered) {
          queue.push({
            ...seed,
            ...board,
            status:
              registered.employer === seed.employer
                ? 'registered'
                : 'employer identity review',
            source: registered.id,
          });
          continue;
        }
        if (
          ![
            'greenhouse',
            'lever',
            'ashby',
            'smartrecruiters',
            'workable',
            'pinpoint',
            'teamtailor',
          ].includes(board.provider) ||
          !/^[a-z0-9-]+$/i.test(board.board)
        ) {
          queue.push({
            ...seed,
            ...board,
            status: 'adapter or board-format review',
          });
          continue;
        }
        if (!checked.has(identity))
          checked.set(
            identity,
            await collectSource('discovery', fetcher, { ...board, ...seed }),
          );
        const snapshot = checked.get(identity);
        queue.push({
          ...seed,
          ...board,
          status: snapshot.complete
            ? 'verify ownership and approve'
            : 'feed verification failed',
          employerInDirectory: companies.some(
            (item) => item.name === seed.employer,
          ),
          raw: snapshot.postings.length,
          shortlist: snapshot.postings.filter((row) => row.triage?.priority)
            .length,
          error: snapshot.error,
        });
      }
    } catch (error) {
      queue.push({
        ...seed,
        status: 'careers-page check failed',
        error: error.message,
      });
    }
  }
  return { checkedAt, employersChecked: seeds.length, queue };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await discoverBoards(employers);
  await mkdir('artifacts/source-discovery', { recursive: true });
  await writeFile(
    'artifacts/source-discovery/queue.json',
    JSON.stringify(result, null, 2),
  );
  console.log(JSON.stringify(result));
}
