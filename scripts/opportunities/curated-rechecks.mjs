import { isCurrentPublicOpportunity } from '../../lib/opportunities/discovery.ts';
import { writeSourceSql } from './source-pilot-store.ts';
import { verificationOutcomes } from './rechecks.mjs';

// Older approved imports with no corresponding complete board. A reachable
// page alone cannot renew their eligibility review or prove a vacancy closed.
const officialHosts = new Map([
  ['Siemens Careers Marketplace', 'jobs.siemens-energy.com'],
  ['SuccessFactors', 'basf.jobs'],
  ['iCIMS', 'careers.arm.com'],
  ['Workday', 'ag.wd3.myworkdayjobs.com'],
  ['workday-abbott-abbottcareers', 'abbott.wd5.myworkdayjobs.com'],
  ['workday-matthey-ext_career_site', 'matthey.wd3.myworkdayjobs.com'],
  ['workday-biibhr-external', 'biibhr.wd3.myworkdayjobs.com'],
  ['AstraZeneca Careers', 'careers.astrazeneca.com'],
  ['cambridge-life-sciences', 'www.exppg.lifesci.cam.ac.uk'],
]);
const source = 'curated-rechecks';

async function probe(record, policies, fetcher) {
  const url = new URL(record.sourceUrl);
  if (
    url.protocol !== 'https:' ||
    url.host !== officialHosts.get(record.sourcePlatform) ||
    url.username ||
    url.password
  )
    return 'unapproved-host';
  const options = () => ({
    signal: AbortSignal.timeout(5000),
    redirect: 'manual',
    headers: {
      'User-Agent':
        'STEMTRACK programme monitor (+https://stemtrack.org/contact)',
    },
  });
  try {
    if (!policies.has(url.origin)) {
      policies.set(url.origin, null);
      const robots = await fetcher(url.origin + '/robots.txt', options());
      if (
        robots.ok &&
        robots.headers.get('content-type')?.includes('text/plain')
      ) {
        // Respect all published disallows, regardless of agent. Unsupported
        // wildcard and delay directives stop probes on this domain.
        const rules = (await robots.text())
          .split(/\r?\n/)
          .map((line) => line.split('#')[0].trim());
        const paths = rules
          .filter((line) => /^disallow\s*:/i.test(line))
          .map((line) => line.slice(line.indexOf(':') + 1).trim())
          .filter(Boolean);
        if (
          !paths.some((path) => /[*$]/.test(path)) &&
          !rules.some((line) => /^crawl-delay/i.test(line))
        )
          policies.set(url.origin, paths);
      }
    }
    const blocked = policies.get(url.origin);
    if (
      !blocked ||
      blocked.some((path) => (url.pathname + url.search).startsWith(path))
    )
      return 'policy-review';
    const response = await fetcher(url.href, { ...options(), method: 'HEAD' });
    if ([403, 429].includes(response.status)) policies.set(url.origin, null);
    return response.ok
      ? 'page-reachable'
      : 'unconfirmed-http-' + response.status;
  } catch {
    return 'unavailable';
  }
}

export async function checkCurated(db, fetcher = fetch, now = new Date()) {
  const saved = (
    await db.query(
      'select version,state from private.opportunity_source_pilot where source_id=$1',
      [source],
    )
  ).rows[0];
  const { rows } = await db.query(
    `
   select r.record, r.public_record, a.availability
   from private.opportunity_reviews r
   left join public.opportunity_source_availability a on a.opportunity_id=r.id
   where r.publishable and r.source_job_id is not null
   and r.source_platform in (select jsonb_array_elements_text($1::jsonb))
   and not exists (select 1 from private.opportunity_source_links l where l.opportunity_id=r.id)
 `,
    [JSON.stringify([...officialHosts.keys()])],
  );
  const pending = rows.filter(
    (item) =>
      isCurrentPublicOpportunity(item.public_record, now) &&
      !['closed', 'review'].includes(item.availability) &&
      now.getTime() - Date.parse(item.record.lastVerified) > 7 * 86400000,
  );
  if (!pending.length) return { checked: 0, reachable: 0 };
  const checkedAt = now.toISOString();
  const checks = verificationOutcomes(
    pending,
    saved?.state.rechecks,
    new Map(),
    checkedAt,
  );
  const policies = new Map();
  let reachable = 0;
  for (const { record } of pending) {
    const item = checks[record.id];
    item.probe = await probe(record, policies, fetcher);
    if (item.probe === 'page-reachable') reachable++;
  }
  await db.exec(
    writeSourceSql(
      source,
      saved?.version ?? 0,
      { observations: [], rechecks: checks, lastRun: checkedAt },
      true,
    ),
  );
  return { checked: pending.length, reachable };
}
