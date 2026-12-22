import { detailDue } from './scan-efficiency.mjs';
import { collectSource, sources, pinpointDescription } from './source-pilot.ts';
import {
  earlyCareerTitle,
  earlyCareerEvidence,
} from './eligibility-evidence.mjs';
import { pathToFileURL } from 'node:url';
import { writeFile, mkdir } from 'node:fs/promises';
const dir = process.env.STEMTRACK_SYNC_ARTIFACTS ?? 'artifacts/backfill';
const placement = (title) =>
  /\b(?:intern(?:ship)?|undergraduate|placement|co-op)\b/i.test(title);
export async function collectSmartDetails(
  keys,
  monitored = new Set(),
  previous = [],
  batch,
) {
  if (batch && keys.length !== 1) throw Error('One current batch per employer');

  await mkdir(dir, { recursive: true });
  for (const key of keys) {
    if (!Object.hasOwn(sources, key)) throw Error('Unknown employer source');
    const provider = sources[key].provider;
    const inline = new Map();
    const snapshot = await collectSource(
      key,
      async (url, options) => {
        const response = await fetch(url, options);
        if (
          response.ok &&
          !['smartrecruiters', 'teamtailor'].includes(provider)
        ) {
          const data = await response.clone().json();
          for (const job of Array.isArray(data)
            ? data
            : (data.jobs ?? data.data ?? [])) {
            if (provider === 'ashby' && job.isListed === false) continue;
            const id =
              provider === 'ashby'
                ? new URL(job.jobUrl).pathname.split('/')[2]
                : String(provider === 'workable' ? job.shortcode : job.id);
            inline.set(
              id,
              provider === 'pinpoint'
                ? {
                    descriptionPlain: pinpointDescription(job),
                    deadline_at: job.deadline_at,
                  }
                : job,
            );
          }
        }
        return response;
      },
      sources[key],
      (id, detail) => inline.set(id, detail),
    );
    const eligible = (snapshot.complete ? snapshot.postings : []).filter(
      (p) =>
        monitored.has(p.id) ||
        (p.triage.countries.length &&
          p.triage.reason !== 'excluded-role' &&
          (provider !== 'smartrecruiters' ||
            /^en(?:-|$)/i.test(p.language ?? '')) &&
          (earlyCareerTitle.test(p.title) ||
            (sources[key].focus === 'early-careers' &&
              /\bNCG\b/.test(p.title)) ||
            /\b(?:summer placement|sandwich placement|placement year|undergraduate placement)\b/i.test(
              p.title,
            ) ||
            (/\b(?:analyst|associate|engineer|consultant|researcher)\b/i.test(
              p.title,
            ) &&
              !/\b(?:senior|principal|staff|director|lead|head)\b/i.test(
                p.title,
              ) &&
              earlyCareerEvidence.test(
                inline.get(p.id)?.descriptionPlain ??
                  inline.get(p.id)?.content ??
                  inline.get(p.id)?.description ??
                  '',
              )))),
    );
    eligible.sort(
      (a, b) =>
        Number(placement(b.title)) - Number(placement(a.title)) ||
        b.triage.priority - a.triage.priority,
    );
    const known = new Map(previous.map((row) => [row.posting.id, row]));
    const due = eligible.filter((p) =>
      detailDue(p, known.get(p.id), monitored, snapshot.collectedAt),
    );
    snapshot.candidateIds = eligible.map((p) => p.id);
    snapshot.detailIds = due.map((p) => p.id);
    if (batch) batch.snapshot = snapshot;
    if (!batch?.memoryOnly)
      await writeFile(dir + '/' + key + '.json', JSON.stringify(snapshot));
    async function capture(id, detail) {
      batch?.details.set(id, detail);
      if (!batch?.memoryOnly)
        await writeFile(
          dir + '/' + key + '-' + id + '.json',
          JSON.stringify(detail),
        );
    }
    let detailRetrieved = 0;
    for (let i = 0; i < due.length; i += 3) {
      await Promise.all(
        due.slice(i, i + 3).map(async (p) => {
          try {
            if (provider !== 'smartrecruiters') {
              if (inline.has(p.id)) {
                await capture(p.id, { inline: inline.get(p.id) });
                detailRetrieved++;
              }
              return;
            }
            const r = await fetch(
              'https://api.smartrecruiters.com/v1/companies/' +
                sources[key].board +
                '/postings/' +
                p.id,
              { signal: AbortSignal.timeout(10000), redirect: 'error' },
            );
            if (r.ok) {
              await capture(p.id, await r.json());
              detailRetrieved++;
            }
          } catch (error) {
            console.error(key, p.id, 'detail unavailable', error.name);
          }
        }),
      );
      if (provider === 'smartrecruiters')
        await new Promise((r) => setTimeout(r, 200));
    }
    console.log(
      JSON.stringify({
        event: 'feed',
        source: key,
        complete: snapshot.complete,
        error: snapshot.error,
        method: sources[key].focus ?? 'general-ats',
        raw: snapshot.postings.length,
        detailRetrieved,
        detected: snapshot.postings.length,
        earlyCareerCandidates: eligible.length,
        undergraduateSignals: eligible.filter(
          (posting) =>
            placement(posting.title) ||
            /\bundergraduate\b/i.test(
              inline.get(posting.id)?.descriptionPlain ?? '',
            ),
        ).length,
        detailCandidates: due.length,
        deferred: eligible.length - due.length,
      }),
    );
  }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  await collectSmartDetails(process.argv.slice(2));
