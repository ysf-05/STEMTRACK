import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { companies } from '../../data/companies.ts';
import { countryCode } from '../../lib/geography.ts';
import { isFinanceRole } from '../../lib/opportunities/editorial-exclusions.ts';
import { digest } from './database-import.ts';
import { earlyCareerTitle } from './eligibility-evidence.mjs';
import { triagePosting } from './source-triage.ts';
import registry from './workday-employer-sites.json' with { type: 'json' };

export interface WorkdaySite {
  provider: 'workday';
  board: string;
  host: string;
  site: string;
  employer: string;
  homepage: string;
  market: string;
}

/**
 * Employer career sites hosted by Workday. These are searched, not enumerated,
 * so a posting missing from a run is never treated as closed. They stay out of
 * the scheduled lifecycle registry for that reason.
 */
export const workdaySites: Record<string, WorkdaySite> = {};
for (const [id, row] of Object.entries(registry)) {
  if (
    !/^[a-z0-9][a-z0-9-]{1,63}$/.test(id) ||
    !/^[a-z0-9-]+\.wd\d{1,3}$/.test(row.host) ||
    !/^[\w-]+$/.test(row.site) ||
    new URL(row.homepage).protocol !== 'https:' ||
    !companies.some((company) => company.name === row.employer)
  )
    throw Error('Invalid Workday employer entry: ' + id);
  workdaySites[id] = Object.freeze({
    ...row,
    provider: 'workday' as const,
    board: row.host.split('.')[0] + '-' + row.site,
  });
}

const searches = [
  'internship',
  'intern ' +
    (new Date().getUTCFullYear() + (new Date().getUTCMonth() >= 7 ? 1 : 0)),
  'co-op student',
  'graduate programme',
  'industrial placement',
  'working student',
];
const pageSize = 20;
const maxPages = 6;
const maxDetails = 90;
const studentTitle =
  /\b(?:summer student|working student|werkstudent\w*|praktik\w+|stage|stagiaire|alternance|apprenti\w*|placement|undergraduate|new grad|early careers?|trainee)\b/i;

// Vendor JSON: every field used below is checked before it is stored.
// oxlint-disable-next-line typescript/no-explicit-any
type Json = Record<string, any>;

async function request(
  url: string,
  fetcher: typeof fetch,
  body?: object,
): Promise<Json> {
  for (let attempt = 0; ; attempt++) {
    const response = await fetcher(url, {
      method: body ? 'POST' : 'GET',
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    });
    if (response.ok) return response.json();
    await response.body?.cancel();
    // Do not keep querying a tenant that asked us to slow down.
    if (response.status < 500 || attempt === 2)
      throw Error('Workday returned HTTP ' + response.status);
    const retryAfter = response.headers.get('Retry-After') ?? '0';
    const wait = /^\d+$/.test(retryAfter)
      ? Number(retryAfter) * 1000
      : Date.parse(retryAfter) - Date.now();
    if (!Number.isFinite(wait) || wait > 5_000)
      throw Error('Workday requested a later retry');
    await new Promise((resolve) =>
      setTimeout(resolve, Math.max(wait, 1_500 * 2 ** attempt)),
    );
  }
}

/** Country filter IDs offered by the site itself, for launch markets only. */
function launchCountryFacets(facets: unknown): Json[] {
  const found: Json[] = [];
  const visit = (rows: unknown, parameter?: string) => {
    if (!Array.isArray(rows)) return;
    for (const row of rows as Json[]) {
      const key = row.facetParameter ?? parameter;
      const country = countryCode(row.descriptor ?? '');
      if (country && row.id && /country|hierarchy/i.test(key ?? ''))
        found.push({ country, facet: { [key]: [row.id] } });
      visit(row.values, key);
    }
  };
  visit(facets);
  return found.filter(
    (row, index) =>
      found.findIndex((other) => other.country === row.country) === index,
  );
}

/** Workday office labels repeat codes and countries; keep the place readable. */
export function workdayLocation(office: string, country: string): string {
  const place = office
    .replace(/^(?:[A-Z]{2}-)+/, '')
    .replace(/-\d.*$/, '')
    .replace(/,\s*[A-Z]{3}$/, '')
    .split(/\s*,\s*|\s+-\s+/)
    .filter(
      (part) =>
        (part && !countryCode(part) && !/^[A-Z]{2}$/.test(part)) ||
        (/^[A-Z]{2}$/.test(part) &&
          country.startsWith('United States') &&
          part !== 'US'),
    )
    .join(', ');
  const label =
    country === 'United States of America' ? 'United States' : country;
  return [place, label].filter(Boolean).join(', ');
}

/** Numeric entities hide levels such as `Bac&#43;5` from text checks. */
export const decodeEntities = (html: string) =>
  html.replace(/&#(\d{2,5});/g, (_, code) =>
    String.fromCodePoint(Number(code)),
  );

/** Short source-backed study and degree statements, never the full advert. */
export function qualificationNotes(html: string): string[] {
  const lines = html
    .replace(/<\/(?:p|li|h\d|div|tr)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(?:nbsp|#xa0|#160);/gi, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&(?:#39|rsquo|#x27);/g, '’')
    .split(/\n|(?<=[.;])\s+(?=[A-Z])/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(
      (line) =>
        line.length > 15 &&
        line.length < 420 &&
        /\b(?:degree|bachelor|undergraduate|master|ph\.?d|doctora|enrol|pursuing|studying|B\.?Sc|BEng|MEng|graduat(?:e|ed|ing|ion)|penultimate|[eé]tudiant|dipl[oô]me|bac ?\+|[eé]cole d.ing|studium|studiengang|immatrikul|studierende)/i.test(
          line,
        ),
    );
  return [...new Set(lines)].slice(0, 4);
}

// A site can suffix a canonical posting with a small location number.
export function hasWorkdayId(path: string, id: string) {
  if (!/^[\w-]+$/.test(id)) return false;
  return (
    path.endsWith('_' + id) || path.replace(/-\d{1,2}$/, '').endsWith('_' + id)
  );
}

export async function collectWorkday(
  id: string,
  fetcher: typeof fetch = fetch,
  site = workdaySites[id],
  trackedUrls: string[] = [],
) {
  if (!site) throw Error('Unknown Workday employer');
  const origin = `https://${site.host}.myworkdayjobs.com`;
  const tenant = site.host.split('.')[0];
  const api = `${origin}/wday/cxs/${tenant}/${site.site}`;
  const found = new Map<string, string>();
  const collectedAt = new Date().toISOString();
  const errors: string[] = [];
  // Run the same search plan for every supported country the tenant offers.
  let markets: Json[] = [];
  try {
    const first = await request(api + '/jobs', fetcher, {
      appliedFacets: {},
      limit: 1,
      offset: 0,
      searchText: '',
    });
    markets = launchCountryFacets(first.facets);
  } catch (error) {
    errors.push((error as Error).message);
  }
  const paused = () =>
    errors.some((message) => /later retry|HTTP (?:401|403|429)/.test(message));
  const plans = [
    ...markets.flatMap(({ facet }) =>
      ['intern', 'graduate', 'student'].map((searchText) => ({
        searchText,
        facet,
        pages: 3,
      })),
    ),
    ...searches.map((searchText) => ({
      searchText,
      facet: {},
      pages: maxPages,
    })),
  ];
  for (const { searchText, facet, pages } of plans) {
    if (paused()) break;
    try {
      for (let page = 0; page < pages; page++) {
        const data = await request(api + '/jobs', fetcher, {
          appliedFacets: facet,
          limit: pageSize,
          offset: page * pageSize,
          searchText,
        });
        if (!Array.isArray(data.jobPostings))
          throw Error('Invalid employer search response');
        const rows = data.jobPostings;
        for (const row of rows)
          if (
            typeof row.title === 'string' &&
            /^\/job\/[^?#]+$/.test(row.externalPath ?? '') &&
            new URL(api + row.externalPath).href.startsWith(api + '/job/') &&
            (earlyCareerTitle.test(row.title) ||
              studentTitle.test(row.title)) &&
            !isFinanceRole(row.title)
          )
            found.set(row.externalPath, row.title);
        if (rows.length < pageSize) break;
      }
    } catch (error) {
      errors.push((error as Error).message);
      if (paused()) break;
    }
  }
  const postings: Json[] = [];
  const details = new Map<string, Json>();
  // Fetch known public requisitions directly even when keyword results rotate.
  const tracked = trackedUrls.flatMap((value) => {
    const url = new URL(value);
    const marker = '/' + site.site + '/job/';
    if (url.origin !== origin || !url.pathname.includes(marker)) return [];
    return [
      url.pathname.slice(url.pathname.indexOf(marker) + site.site.length + 1),
    ];
  });
  // Spend the detail budget first on titles the English review rules can assess.
  const needsTranslation = (title: string) =>
    /\b(?:werkstudent\w*|praktik\w*|stagiaire|alternance|apprenti\w*|stage)\b/i.test(
      title,
    );
  const ranked = [...found].sort(
    (a, b) => Number(needsTranslation(a[1])) - Number(needsTranslation(b[1])),
  );
  const paths = [
    ...new Set([
      ...tracked,
      ...ranked.slice(0, maxDetails).map(([path]) => path),
    ]),
  ];
  for (let index = 0; index < paths.length && !paused(); index += 2)
    await Promise.all(
      paths.slice(index, index + 2).map(async (path) => {
        try {
          const { jobPostingInfo: job } = await request(api + path, fetcher);
          const url = new URL(job.externalUrl);
          const country = countryCode(job.country?.descriptor ?? '');
          if (
            url.origin !== origin ||
            url.username ||
            url.password ||
            !url.pathname.includes('/' + site.site + '/job/') ||
            !hasWorkdayId(url.pathname, job.jobReqId) ||
            !hasWorkdayId(path, job.jobReqId) ||
            job.posted !== true ||
            job.canApply !== true ||
            !/^[\w-]+$/.test(job.jobReqId ?? '') ||
            !country ||
            details.has(job.jobReqId)
          )
            return;
          const sourceUrl = url.origin + url.pathname;
          const description = decodeEntities(String(job.jobDescription ?? ''));
          postings.push({
            id: job.jobReqId,
            title: String(job.title).trim(),
            location: workdayLocation(
              String(job.location ?? ''),
              job.country.descriptor,
            ),
            sourceUrl,
            applicationUrl: sourceUrl + '/apply',
            sourcePostedDate: job.startDate,
            descriptionDigest: digest(description),
            triage: triagePosting(job.title, description, '', [
              job.country.descriptor,
            ]),
          });
          details.set(job.jobReqId, {
            inline: {
              posted: true,
              canApply: true,
              jobReqId: job.jobReqId,
              description,
              qualificationNotes: qualificationNotes(description),
              ...(job.endDate ? { deadline_at: job.endDate + 'T00:00' } : {}),
            },
          });
        } catch (error) {
          errors.push((error as Error).message);
        }
      }),
    );
  return {
    snapshot: {
      source: id,
      collectedAt,
      // Search-scoped: usable for additions, never as evidence of closure.
      scope: 'search' as const,
      complete: false, // search results are never a full employer inventory
      additionsAvailable: postings.length > 0,
      postings,
      matched: found.size,
      ...(errors.length ? { error: [...new Set(errors)].join('; ') } : {}),
    },
    details,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const directory =
    process.env.STEMTRACK_SYNC_ARTIFACTS ?? 'artifacts/backfill';
  await mkdir(directory, { recursive: true });
  const queue =
    process.argv.length > 2 ? process.argv.slice(2) : Object.keys(workdaySites);
  // Six employers at once, three requests each; Workday throttles bursts.
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let id = queue.shift(); id; id = queue.shift()) {
        try {
          const { snapshot, details } = await collectWorkday(id);
          await writeFile(`${directory}/${id}.json`, JSON.stringify(snapshot));
          for (const [job, detail] of details)
            await writeFile(
              `${directory}/${id}-${job}.json`,
              JSON.stringify(detail),
            );
          console.log(
            JSON.stringify({
              source: id,
              matched: snapshot.matched,
              usable: details.size,
              error: snapshot.error,
            }),
          );
        } catch (error) {
          console.log(
            JSON.stringify({ source: id, error: (error as Error).message }),
          );
        }
      }
    }),
  );
}
