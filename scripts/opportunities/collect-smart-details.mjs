import { opportunityRoleCategory } from '../../lib/opportunities/role-category.ts';
import { detailDue } from './scan-efficiency.mjs';
import {
  collectSource,
  collectSubscription,
  targetedBoards,
  sources,
  pinpointDescription,
} from './source-pilot.ts';
import {
  earlyCareerTitle,
  earlyCareerEvidence,
} from './eligibility-evidence.mjs';
import { pathToFileURL } from 'node:url';
import { writeFile, mkdir } from 'node:fs/promises';
const dir = process.env.STEMTRACK_SYNC_ARTIFACTS ?? 'artifacts/backfill';
const placement = (title) =>
  /\b(?:intern(?:ship)?|undergraduate|placement|co-op)\b/i.test(title);
// This changes review order, never eligibility, publication or catalogue tags.
export function reviewPriority(posting) {
  const category = opportunityRoleCategory({
    title: posting.title,
    summary: '',
  });
  return (
    (category && category !== 'engineering' ? 1000 : 0) +
    (placement(posting.title) ? 200 : 0) +
    posting.triage.priority
  );
}
// Keep full feed membership for closure detection. Narrow the initial
// review on broad boards to the programmes for which we verified a route.
export function inIntakeScope(key, title) {
  if (key === 'neptune-medical')
    return /clinical|biomedical|research/i.test(title);
  if (key === 'heartflow')
    return /clinical|medical|imaging|software|system test|data science/i.test(
      title,
    );
  if (key === 'tactile-medical')
    return /data analytics|clinical|biostatistic|biomedical|research|quality systems|software|firmware/i.test(
      title,
    );
  if (key === 'element-biosciences')
    return /software|embedded system|bioinformatics|genomics|AI intern/i.test(
      title,
    );
  if (key === 'cell-signaling')
    return /lab |technology|sustainability/i.test(title);
  if (key === 'precision-aq')
    return /medical writing|market access|health economics|clinical/i.test(
      title,
    );
  if (key === 'langan-environmental')
    return /\b(?:environmental|ecology|hydrogeology|remediation)\b/i.test(
      title,
    );
  if (key === 'veeva-consulting')
    return (
      /\bconsultant\b/i.test(title) &&
      /\bentry.level\b/i.test(title) &&
      /\b(?:technology|technical|clinical data|agentic CRM)\b/i.test(title)
    );
  return true;
}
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
    const direct = new Map();
    const snapshot =
      batch && targetedBoards.has(key)
        ? await collectSubscription(key, monitored, fetch, direct)
        : await collectSource(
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
                      : String(
                          provider === 'workable' ? job.shortcode : job.id,
                        );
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
        (inIntakeScope(key, p.title) &&
          p.triage.countries.length &&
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
    eligible.sort((a, b) => reviewPriority(b) - reviewPriority(a));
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
    const metrics = {
      event: 'feed',
      source: key,
      complete: snapshot.complete,
      error: snapshot.error,
      method: sources[key].focus ?? 'general-ats',
      raw: snapshot.subscription
        ? snapshot.subscription.scanned + snapshot.subscription.lookups
        : snapshot.postings.length,
      ...(snapshot.subscription
        ? {
            method: 'student-subscription',
            exactChecks: snapshot.subscription.lookups,
          }
        : {}),
      detailRetrieved: 0,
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
    };
    if (provider === 'smartrecruiters' && batch) {
      // The complete membership is already captured. Request bodies only as
      // review reaches them, so a protected form stops this board's detail I/O.
      batch.feed = metrics;
      const read = smartDetailReader(sources[key].board, capture, metrics);
      batch.readDetail = async (id, health) => {
        if (!direct.has(id) || health.paused) return read(id, health);
        metrics.detailRetrieved++;
        return direct.get(id);
      };
      continue;
    }
    const reader = smartDetailReader(sources[key].board, capture, metrics);
    const health = {};
    for (const p of due) {
      if (provider === 'smartrecruiters') {
        try {
          await reader(p.id, health);
        } catch (error) {
          console.error(key, p.id, 'detail unavailable', error.name);
        }
      } else if (inline.has(p.id)) {
        await capture(p.id, { inline: inline.get(p.id) });
        metrics.detailRetrieved++;
      }
    }
    console.log(JSON.stringify(metrics));
  }
}

export function smartDetailReader(board, capture, metrics, fetcher = fetch) {
  let next = 0;
  return async (id, health) => {
    if (health.paused) {
      metrics.blockedDetailsDeferred =
        (metrics.blockedDetailsDeferred ?? 0) + 1;
      throw Error('application checks paused');
    }
    if (!/^[0-9]+$/.test(id)) throw Error('detail unavailable');
    const endpoint =
      'https://api.smartrecruiters.com/v1/companies/' +
      board +
      '/postings/' +
      id;
    for (let attempt = 0; attempt < 2; attempt++) {
      if (next > Date.now())
        await new Promise((resolve) => setTimeout(resolve, next - Date.now()));
      next = Date.now() + 200;
      try {
        const response = await fetcher(endpoint, {
          signal: AbortSignal.timeout(10000),
          redirect: 'error',
        });
        if (response.ok) {
          const body = await response.json();
          if (String(body.id) !== id) break;
          await capture(id, body);
          metrics.detailRetrieved++;
          return body;
        }
        await response.body?.cancel();
        if ([401, 403, 429].includes(response.status)) health.paused = true;
        if (response.status < 500 || response.headers.has('retry-after')) break;
      } catch {
        // One bounded retry on a transient transport failure.
      }
      next = Date.now() + 800;
    }
    throw Error('detail unavailable');
  };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  await collectSmartDetails(process.argv.slice(2));
