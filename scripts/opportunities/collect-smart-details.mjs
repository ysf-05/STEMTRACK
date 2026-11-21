import { collectSource, sources } from './source-pilot.ts';
import { pathToFileURL } from 'node:url';
import { writeFile, mkdir } from 'node:fs/promises';
const dir = 'artifacts/backfill';
export async function collectSmartDetails(keys) {
  await mkdir(dir, { recursive: true });
  for (const key of keys) {
    if (!Object.hasOwn(sources, key)) throw Error('Unknown employer source');
    const provider = sources[key].provider;
    const inline = new Map();
    const snapshot = await collectSource(key, async (url, options) => {
      const response = await fetch(url, options);
      if (response.ok && provider !== 'smartrecruiters') {
        const data = await response.clone().json();
        for (const job of Array.isArray(data) ? data : (data.jobs ?? [])) {
          if (provider === 'ashby' && job.isListed === false) continue;
          const id =
            provider === 'ashby'
              ? new URL(job.jobUrl).pathname.split('/')[2]
              : String(provider === 'workable' ? job.shortcode : job.id);
          inline.set(id, job);
        }
      }
      return response;
    });
    await writeFile(dir + '/' + key + '.json', JSON.stringify(snapshot));
    const eligible = snapshot.postings.filter(
      (p) =>
        p.triage.countries.length &&
        (provider !== 'smartrecruiters' ||
          /^en(?:-|$)/i.test(p.language ?? '')) &&
        /intern\b|internship|graduate\b|entry.level|placement|co.op|year.in.industry|studentship|summer researcher|research assistant/i.test(
          p.title,
        ),
    );
    console.log(
      JSON.stringify({
        event: 'feed',
        source: key,
        complete: snapshot.complete,
        error: snapshot.error,
        raw: snapshot.postings.length,
        detailCandidates: eligible.length,
      }),
    );
    for (let i = 0; i < eligible.length; i += 3) {
      await Promise.all(
        eligible.slice(i, i + 3).map(async (p) => {
          try {
            if (provider !== 'smartrecruiters') {
              if (inline.has(p.id))
                await writeFile(
                  dir + '/' + key + '-' + p.id + '.json',
                  JSON.stringify({ inline: inline.get(p.id) }),
                );
              return;
            }
            const r = await fetch(
              'https://api.smartrecruiters.com/v1/companies/' +
                sources[key].board +
                '/postings/' +
                p.id,
              { signal: AbortSignal.timeout(10000), redirect: 'error' },
            );
            if (r.ok)
              await writeFile(
                dir + '/' + key + '-' + p.id + '.json',
                JSON.stringify(await r.json()),
              );
          } catch (error) {
            console.error(key, p.id, 'detail unavailable', error.name);
          }
        }),
      );
      await new Promise((r) => setTimeout(r, 200));
    }
  }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  await collectSmartDetails(process.argv.slice(2));
