import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import programmes from '../../data/programme-watch.json' with { type: 'json' };
import { allowedPageFetcher } from '../../lib/opportunities/monitored-pages.ts';
import { checkProgramme } from '../../lib/opportunities/programme-monitor.ts';
export { programmeStatus } from '../../lib/opportunities/programme-monitor.ts';

export async function monitorResearchProgrammes(
  fetcher = fetch,
  now = new Date(),
) {
  const read = allowedPageFetcher(
    programmes.map((p) => ({ homepage: p.url })),
    fetcher,
  );
  const results = {};
  const pending = programmes.slice();
  // Keep same-site requests sequential. Only verified enum values and dates
  // may reach the Actions log, never text, markup or remote redirects.
  const hosts = [...new Set(pending.map((p) => new URL(p.url).hostname))];
  async function worker() {
    while (hosts.length) {
      const host = hosts.shift();
      for (const p of pending.filter((x) => new URL(x.url).hostname === host)) {
        results[p.id] = await checkProgramme(p, read, now.getTime());
      }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  return results;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const results = await monitorResearchProgrammes();
  await mkdir('artifacts/source-discovery', { recursive: true });
  await writeFile(
    'artifacts/source-discovery/research-programmes.json',
    JSON.stringify(results, null, 2),
  );
  console.log(JSON.stringify({ programmeWatch: results }));
  if (!Object.values(results).some((row) => row.state !== 'unavailable'))
    throw Error('No programme pages could be verified');
}
