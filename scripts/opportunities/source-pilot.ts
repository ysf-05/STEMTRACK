import { readTeamtailorBoard } from './teamtailor-rss.ts';
import { digest } from './database-import.ts';
import { countryCode } from '../../lib/geography.ts';
import { OPPORTUNITY_TYPES } from '../../lib/opportunities/schema.ts';
import type { OpportunityType } from '../../data/types.ts';
import {
  universityStage,
  type UniversityStage,
} from '../../lib/opportunities/university.ts';

import {
  sources,
  type EmployerSource,
  type SourceId,
} from './employer-sources.ts';
import { triagePosting } from './source-triage.ts';
export { sources, type SourceId } from './employer-sources.ts';
export interface Posting {
  id: string;
  title: string;
  sourceUrl: string;
  location: string;
  descriptionDigest?: string;
  sourcePostedDate?: string;
  language?: string;
  applicationUrl?: string;
  triage?: ReturnType<typeof triagePosting>;
}
export interface Snapshot {
  source: SourceId;
  collectedAt: string;
  complete: boolean;
  postings: Posting[];
  subscription?: {
    scope: string;
    negatives: string[];
    tracked: number;
    scanned: number;
    lookups: number;
  };
  error?: string;
}

function objectField(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Expected a feed object');
  return value as Record<string, unknown>;
}

function textField(value: unknown): string {
  if (typeof value !== 'string' || !value.trim())
    throw new Error('Missing posting field');
  return value.trim();
}

function postingUrl(value: unknown, host: RegExp, board: string) {
  const url = new URL(textField(value));
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.port ||
    !host.test(url.hostname) ||
    url.pathname.split('/')[1]?.toLowerCase() !== board.toLowerCase()
  ) {
    throw new Error('Posting URL does not belong to the registered source');
  }
  return url.href;
}

function greenhousePostingUrl(
  config: { board: string; greenhouseEmbedPath?: string },
  job: Record<string, unknown>,
) {
  if (config.greenhouseEmbedPath) {
    const url = new URL(textField(job.absolute_url));
    if (
      !url.username &&
      !url.password &&
      url.origin + url.pathname === config.greenhouseEmbedPath &&
      url.searchParams.getAll('gh_jid').length === 1 &&
      url.searchParams.get('gh_jid') === String(job.id)
    )
      return url.href;
  }
  return postingUrl(
    job.absolute_url,
    /^(job-boards|boards)(?:\.eu)?\.greenhouse\.io$/,
    config.board,
  );
}

async function fetchFeed(url: string, fetcher: typeof fetch): Promise<unknown> {
  for (let attempt = 0; attempt < 3; attempt++) {
    let response: Response;
    try {
      response = await fetcher(url, {
        redirect: 'error',
        signal: AbortSignal.timeout(8_000),
      });
    } catch {
      if (attempt === 2) throw new Error('Feed request failed after retries');
      await new Promise((resolve) => setTimeout(resolve, 300 * 2 ** attempt));
      continue;
    }
    if (response.ok) return response.json();
    if ((response.status !== 429 && response.status < 500) || attempt === 2)
      throw new Error(`Feed returned HTTP ${response.status}`);
    const retryAfter = response.headers.get('Retry-After');
    const wait = retryAfter
      ? /^\d+$/.test(retryAfter)
        ? Number(retryAfter) * 1_000
        : Date.parse(retryAfter) - Date.now()
      : 300 * 2 ** attempt;
    if (!Number.isFinite(wait) || wait > 5_000)
      throw new Error('Feed requested a later retry');
    await response.body?.cancel();
    await new Promise((resolve) => setTimeout(resolve, Math.max(wait, 0)));
  }
  throw new Error('Feed retry budget exhausted');
}

async function fetchJson(url: string, fetcher: typeof fetch) {
  return objectField(await fetchFeed(url, fetcher));
}

async function fetchLeverBoard(
  board: string,
  fetcher: typeof fetch,
): Promise<unknown[]> {
  const pageSize = 100;
  const postings: unknown[] = [];
  for (let skip = 0; skip < 2_000; skip += pageSize) {
    const page = await fetchFeed(
      `https://api.lever.co/v0/postings/${board}?mode=json&limit=${pageSize}&skip=${skip}`,
      fetcher,
    );
    if (!Array.isArray(page) || page.length > pageSize)
      throw new Error('Incomplete Lever pagination');
    postings.push(...page);
    if (page.length < pageSize) return postings;
  }
  throw new Error('Lever pagination exceeded the configured board budget');
}

// Lever's country describes the primary office. Do not propagate it to
// additional cities or silently discard an unsupported or conflicting code.
export function leverTriage(
  title: string,
  description: string,
  location: string,
  country: unknown,
) {
  const plain = triagePosting(title, description, location);
  const parts = location.split(/[;•|]|\s+(?:or|\/)\s+/i);
  const primary =
    typeof country === 'string' ? countryCode(country) : undefined;
  if (
    (country != null && !primary) ||
    (primary && plain.countries.some((value) => value !== primary)) ||
    (parts.length > 1 &&
      parts.some((part) => !triagePosting(title, '', part).countries.length))
  )
    return { ...plain, countries: [], priority: 0, reason: 'location-review' };
  return primary
    ? triagePosting(title, description, location, [primary])
    : plain;
}

// Only use a state abbreviation when both the role and the vacancy's own
// structured office identify the same state. CA alone is ambiguous.
export function greenhouseOfficeCodes(
  location: string,
  offices: unknown,
): string[] {
  if (!Array.isArray(offices) || !offices.length) return [];
  const states = [
    ['CA', 'California'],
    ['NC', 'North Carolina'],
    ['WA', 'Washington'],
    ['MA', 'Massachusetts'],
    ['TX', 'Texas'],
    ['NY', 'New York'],
    ['CO', 'Colorado'],
    ['IL', 'Illinois'],
    ['NJ', 'New Jersey'],
  ];
  const parts = location.split(/[;•|]|\s+(?:or|\/)\s+/i).map((x) => x.trim());
  const corroborated = parts.every((part) =>
    states.some(([code, name]) => {
      if (![code, name].some((state) => part.endsWith(', ' + state)))
        return false;
      return offices.some((office) => {
        const value = String(office?.location ?? '');
        return (
          value === name ||
          value === part + ', United States' ||
          value === part + ', USA' ||
          (part.endsWith(', ' + code) &&
            value === part.slice(0, -code.length) + name + ', United States')
        );
      });
    }),
  );
  return corroborated ? ['US'] : [];
}

// Exact employer locations corroborated by https://www.langan.com/locations/category/us-offices
// An unrecognised city, a partial match or a different tenant stays in review.
const langanOffices = new Set([
  'Arlington, VA',
  'Chicago, IL',
  'Doylestown, PA',
  'Houston, TX',
  'Melville, NY',
  'Milwaukee, WI',
  'Nashville, TN',
  'New York, NY',
  'Parsippany, NJ',
  'Philadelphia, PA',
  'Princeton, NJ',
  'Syracuse, NY',
]);

export function greenhouseTriage(job: Record<string, unknown>, board?: string) {
  const location = textField(objectField(job.location).name);
  const offices = job.offices;
  const locations = location
    .split(/[;•|]|\s+(?:or|\/)\s+/i)
    .map((part) => part.trim());
  // The employer vacancies name the exact city/state, but the ATS omits
  // country codes and returns a null office. Never inherit a whole tenant.
  const officeCountries =
    (board === 'cellsignalingtechnology79' &&
      /^Danvers, MA$/i.test(location)) ||
    (board === 'tactilemedical' &&
      ['Minneapolis, Minnesota', 'New Brighton, Minnesota'].includes(
        location,
      )) ||
    (board === 'heartflowinc' &&
      location === 'San Francisco, California' &&
      Array.isArray(offices) &&
      offices.some((office) => office?.name === 'San Francisco')) ||
    (board === 'elementbiosciences' && location === 'San Diego - Headquarters')
      ? ['US']
      : board === 'langanengineeringandenvironmentalservicesllc' &&
          Array.isArray(offices) &&
          locations.every(
            (part) =>
              langanOffices.has(part) &&
              offices.some((o) => o?.location === part),
          )
        ? ['US']
        : greenhouseOfficeCodes(location, offices);
  const triage = triagePosting(
    textField(job.title),
    typeof job.content === 'string' ? job.content : '',
    location,
    officeCountries,
  );
  const explicit = Array.isArray(job.metadata)
    ? job.metadata
        .filter((x) => x?.name === 'Country' && x.value != null)
        .flatMap((x) => x.value)
    : [];
  const parts = location.split(/[;•|]|\s+(?:or|\/)\s+/i);
  if (!explicit.length) {
    if (
      parts.length > 1 &&
      !officeCountries.length &&
      parts.some((part) => !triagePosting('', '', part).countries.length)
    )
      return {
        ...triage,
        countries: [],
        priority: 0,
        reason: 'location-review',
      };
    return triage;
  }
  const countries = explicit.map((value) =>
    typeof value === 'string' ? countryCode(value) : undefined,
  );
  if (
    countries.some((x) => !x) ||
    triage.countries.some((code) => !countries.includes(code))
  )
    return { ...triage, countries: [], priority: 0, reason: 'location-review' };
  return triagePosting(
    textField(job.title),
    typeof job.content === 'string' ? job.content : '',
    location,
    explicit,
  );
}

// The student feeds share ATS identifiers with each employer's primary board.
// Fail closed if a tenant is renamed or stops returning its ownership evidence.
export function validateStudentBoard(
  board: string,
  job: Record<string, unknown>,
) {
  if (
    board === 'asteraearlycareer2027' &&
    (job.company_name !== 'Astera Labs Early Career - North America 2027' ||
      !Array.isArray(job.metadata) ||
      ![12428963005, 12122734005, 12122790005, 7826080005].every((id) =>
        (job.metadata as { id: number }[]).some((field) => field.id === id),
      ))
  )
    throw Error('Unverified Astera Labs board identity');
  if (
    board === 'formlabsinternships' &&
    (job.company_name !== 'Formlabs Internships' ||
      !Array.isArray(job.offices) ||
      !job.offices.some((office) => office.id === 3986))
  )
    throw Error('Unverified Formlabs board identity');
  if (
    board === 'tenstorrentuniversity' &&
    job.company_name !== 'Tenstorrent University Jobs'
  )
    throw Error('Unverified Tenstorrent board identity');
}

export function pinpointDescription(job: Record<string, unknown>): string {
  return [
    job.description,
    job.key_responsibilities,
    job.skills_knowledge_expertise,
  ]
    .filter((value): value is string => typeof value === 'string')
    .join(' ');
}

function smartPosting(board: string, job: Record<string, unknown>): Posting {
  const location = objectField(job.location);
  const language = job.language ? objectField(job.language).code : undefined;
  const id = textField(job.id);
  if (!/^\d+$/.test(id))
    throw new Error('Unexpected SmartRecruiters posting ID');
  return {
    id,
    title: textField(job.name),
    sourceUrl: `https://jobs.smartrecruiters.com/${board}/${id}`,
    location: [location.city, location.country]
      .filter((value) => typeof value === 'string')
      .join(', '),
    language: typeof language === 'string' ? language : undefined,
    triage: triagePosting(
      textField(job.name),
      '',
      '',
      typeof location.country === 'string' ? [location.country] : [],
    ),
  };
}

// Every page of each student query AND every published ID must be accounted for.
// Keywords define discovery, never verification or closure.
export const targetedBoards = new Set([
  'turner',
  'sopra',
  'sgs',
  'alten',
  'afry',
  'ramboll',
  'assystem',
  'bosch',
  'aecom',
  'eurofins',
  'abbvie',
  'egis',
  'intuitive',
]);

// An unscoped 'intern' also matches 'internal' and 'international' on this
// provider. Supplement only the boards/markets with demonstrated missed roles.
// These filters are a discovery hint. Location and eligibility still come from
// each vacancy. Every monitored ID is checked regardless of these terms.
const internMarkets = new Map([
  ['bosch', 'us'],
  ['sgs', 'us'],
  ['eurofins', 'us'],
  ['intuitive', 'us'],
  ['abbvie', 'sa'],
]);

export async function collectSubscription(
  source: string,
  monitored: ReadonlySet<string>,
  fetcher = fetch,
  details = new Map<string, unknown>(),
): Promise<Snapshot> {
  const config = sources[source];
  if (!targetedBoards.has(source) || config?.provider !== 'smartrecruiters')
    throw Error('Unknown student subscription');
  const today = new Date();
  const terms = [
    'internship',
    'placement',
    'graduate',
    String(today.getUTCFullYear() + (today.getUTCMonth() >= 7 ? 1 : 0)),
  ];
  if (source === 'ramboll') terms.push('summer');
  const market = internMarkets.get(source);
  if (market) terms.push('intern');
  const posts = new Map<string, Posting>();
  const negatives: string[] = [];
  let scanned = 0,
    lookups = 0;
  try {
    for (const term of terms) {
      const result = await collectSource(
        source,
        (url, options) => {
          const endpoint = new URL(url instanceof Request ? url.url : url);
          endpoint.searchParams.set('q', term);
          if (market && term === 'intern')
            endpoint.searchParams.set('country', market);
          return fetcher(endpoint.href, options);
        },
        config,
        undefined,
        true,
        1200,
      );
      if (!result.complete)
        throw Error(result.error || 'Incomplete student search');
      scanned += result.postings.length;
      for (const posting of result.postings) {
        const previous = posts.get(posting.id);
        if (previous && JSON.stringify(previous) !== JSON.stringify(posting))
          throw Error('Inconsistent posting across queries');
        posts.set(posting.id, posting);
      }
    }
    for (const id of monitored) {
      if (posts.has(id)) continue;
      if (!/^\d+$/.test(id) || ++lookups > 100)
        throw Error('Review subscription coverage');
      const url =
        'https://api.smartrecruiters.com/v1/companies/' +
        config.board +
        '/postings/' +
        id;
      let value: unknown;
      try {
        value = await fetchFeed(url, fetcher);
      } catch (e) {
        if (
          e instanceof Error &&
          /^Feed returned HTTP (404|410)$/.test(e.message)
        ) {
          negatives.push(id);
          continue;
        }
        throw e;
      }
      const job = objectField(value);
      if (
        job.id !== id ||
        textField(objectField(job.company).identifier).toLowerCase() !==
          config.board.toLowerCase() ||
        typeof job.active !== 'boolean'
      )
        throw Error('Unconfirmed tracked posting');
      if (!job.active) {
        negatives.push(id);
        continue;
      }
      if (job.visibility !== 'PUBLIC')
        throw Error('Tracked posting visibility changed');
      posts.set(id, smartPosting(config.board, job));
      details.set(id, job);
    }
    return {
      source,
      collectedAt: new Date().toISOString(),
      complete: true,
      postings: [...posts.values()],
      subscription: {
        scope: terms.join('|') + (market ? '@' + market : ''),
        negatives,
        scanned,
        lookups,
        tracked: monitored.size,
      },
    };
  } catch (e) {
    return {
      source,
      collectedAt: new Date().toISOString(),
      complete: false,
      postings: [],
      error: e instanceof Error ? e.message : 'Subscription incomplete',
    };
  }
}

export async function collectSource(
  source: SourceId,
  fetcher = fetch,
  config: EmployerSource = sources[source],
  onInline?: (id: string, description: { descriptionPlain: string }) => void,
  retryDrift = true,
  maximumResults = 15_000,
): Promise<Snapshot> {
  if (!config) throw new Error('Unknown recruitment source');
  const board = encodeURIComponent(config.board);
  const postings: Posting[] = [];
  try {
    let total: number;
    if (config.provider === 'greenhouse') {
      const data = await fetchJson(
        `https://boards-api.greenhouse.io/v1/boards/${config.board}/jobs?content=true`,
        fetcher,
      );
      const reportedTotal = objectField(data.meta).total;
      if (typeof reportedTotal !== 'number')
        throw new Error('Missing Greenhouse count');
      total = reportedTotal;
      if (!Array.isArray(data.jobs) || data.jobs.length > 2_000)
        throw new Error('Unexpected Greenhouse envelope');
      for (const value of data.jobs as unknown[]) {
        const job = objectField(value);
        validateStudentBoard(config.board, job);
        if (!Number.isSafeInteger(job.id))
          throw new Error('Missing Greenhouse posting ID');
        postings.push({
          id: String(job.id),
          title: textField(job.title),
          sourceUrl: greenhousePostingUrl(config, job),
          location: textField(objectField(job.location).name),
          descriptionDigest:
            typeof job.content === 'string' ? digest(job.content) : undefined,
          language: typeof job.language === 'string' ? job.language : undefined,
          triage: greenhouseTriage(job, config.board),
        });
      }
    } else if (config.provider === 'teamtailor') {
      const entries = await readTeamtailorBoard(config, fetcher);
      total = entries.length;
      for (const { description, countries, ...posting } of entries) {
        onInline?.(posting.id, { descriptionPlain: description });
        postings.push({
          ...posting,
          descriptionDigest: digest(description),
          triage: triagePosting(
            posting.title,
            description,
            posting.location,
            countries,
          ),
        });
      }
    } else if (config.provider === 'pinpoint') {
      const origin = `https://${config.board}.pinpointhq.com`;
      const data = await fetchJson(origin + '/postings.json', fetcher);
      if (!Array.isArray(data.data) || data.data.length > 2_000)
        throw new Error('Unexpected Pinpoint public board envelope');
      total = data.data.length;
      for (const value of data.data) {
        const job = objectField(value);
        const id = textField(job.id);
        const sourceUrl = new URL(textField(job.url));
        if (
          !/^\d+$/.test(id) ||
          (sourceUrl.origin !== origin &&
            sourceUrl.origin !== config.pinpointCareerOrigin) ||
          sourceUrl.username ||
          sourceUrl.password ||
          sourceUrl.search ||
          sourceUrl.hash ||
          !/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?postings\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(
            sourceUrl.pathname,
          )
        )
          throw new Error('Invalid Pinpoint posting identity');
        const title = textField(job.title);
        const office = objectField(job.location ?? {});
        const location = [
          ...new Set(
            [office.name, office.province]
              .filter(
                (part): part is string =>
                  typeof part === 'string' && Boolean(part.trim()),
              )
              .map((part) => part.trim()),
          ),
        ].join(', ');
        const description = pinpointDescription(job);
        postings.push({
          id,
          title,
          location,
          sourceUrl: sourceUrl.href,
          applicationUrl: sourceUrl.href + '/applications/new',
          descriptionDigest: digest([description, job.deadline_at]),
          triage: triagePosting(title, description, location),
        });
      }
    } else if (config.provider === 'workable') {
      // Workable's public accounts endpoint redirects here for published jobs.
      const data = await fetchJson(
        `https://apply.workable.com/api/v1/widget/accounts/${board}?details=true`,
        fetcher,
      );
      if (
        textField(data.name).toLowerCase() !== config.employer.toLowerCase() ||
        !Array.isArray(data.jobs) ||
        data.jobs.length > 2_000
      )
        throw new Error('Unexpected Workable employer or envelope');
      total = data.jobs.length;
      for (const value of data.jobs) {
        const job = objectField(value);
        const id = textField(job.shortcode);
        if (!/^[A-F0-9]{10}$/.test(id))
          throw new Error('Invalid Workable posting ID');
        const root = 'https://apply.workable.com/j/' + id;
        if (job.url !== root || job.application_url !== root + '/apply')
          throw new Error(
            'Workable link does not match its published posting ID',
          );
        const title = textField(job.title);
        const country = textField(job.country);
        const location = [job.city, job.state, country]
          .filter((value) => typeof value === 'string' && value)
          .join(', ');
        const description =
          typeof job.description === 'string' ? job.description : '';
        postings.push({
          id,
          title,
          location,
          sourceUrl: root,
          applicationUrl: root + '/apply',
          descriptionDigest: digest(description),
          triage: triagePosting(title, description, location),
        });
      }
    } else if (config.provider === 'lever' || config.provider === 'ashby') {
      const lever = config.provider === 'lever';
      const host = lever ? /^jobs\.lever\.co$/ : /^jobs\.ashbyhq\.com$/;
      const values = lever
        ? await fetchLeverBoard(board, fetcher)
        : (
            await fetchJson(
              `https://api.ashbyhq.com/posting-api/job-board/${board}`,
              fetcher,
            )
          ).jobs;
      if (!Array.isArray(values) || values.length > 2_000)
        throw new Error('Unexpected public board envelope');
      for (const value of values as unknown[]) {
        const job = objectField(value);
        if (!lever && job.isListed === false) continue;
        const sourceUrl = postingUrl(
          lever ? job.hostedUrl : job.jobUrl,
          host,
          config.board,
        );
        const id = new URL(sourceUrl).pathname.split('/')[2];
        if (!id || !/^[a-f0-9-]{36}$/i.test(id) || (lever && job.id !== id))
          throw new Error('Invalid vendor posting ID');
        const applicationUrl = postingUrl(job.applyUrl, host, config.board);
        if (
          new URL(applicationUrl).pathname.split('/')[2] !== id ||
          (lever &&
            new URL(applicationUrl).pathname !==
              new URL(sourceUrl).pathname + '/apply')
        )
          throw new Error('Apply link points to a different posting');
        const title = textField(lever ? job.text : job.title);
        const categories = lever ? objectField(job.categories) : {};
        const location = [
          categories.location,
          job.location,
          ...(Array.isArray(categories.allLocations)
            ? categories.allLocations
            : []),
          ...(Array.isArray(job.secondaryLocations)
            ? job.secondaryLocations.map((value) => objectField(value).location)
            : []),
        ]
          .filter((value): value is string => typeof value === 'string')
          .filter((value, index, list) => list.indexOf(value) === index)
          .join('; ');
        const address = job.address
          ? objectField(job.address).postalAddress
          : undefined;
        const primaryCountry = address
          ? objectField(address).addressCountry
          : undefined;
        const description = [
          job.descriptionPlain,
          job.descriptionHtml,
          job.description,
          job.additionalPlain,
          job.lists,
        ]
          .map((value) =>
            typeof value === 'string' ? value : JSON.stringify(value ?? ''),
          )
          .join(' ');
        postings.push({
          id,
          title,
          sourceUrl,
          applicationUrl,
          location,
          descriptionDigest: digest(description),
          triage: lever
            ? leverTriage(title, description, location, job.country)
            : triagePosting(
                title,
                description,
                location,
                typeof primaryCountry === 'string' ? [primaryCountry] : [],
              ),
        });
      }
      total = postings.length;
    } else {
      const limit = 100;
      let expectedTotal: number | undefined;
      for (let offset = 0; offset < 15_000; offset += limit) {
        const data = await fetchJson(
          `https://api.smartrecruiters.com/v1/companies/${config.board}/postings?limit=${limit}&offset=${offset}`,
          fetcher,
        );
        if (
          typeof data.totalFound !== 'number' ||
          !Number.isSafeInteger(data.totalFound) ||
          data.totalFound < 0 ||
          !Array.isArray(data.content) ||
          data.offset !== offset ||
          data.content.length !==
            Math.min(limit, Math.max(0, data.totalFound - offset))
        )
          throw new Error('Incomplete SmartRecruiters pagination');
        if (data.totalFound > maximumResults)
          throw Error('Search exceeds intake limit');
        if (expectedTotal !== undefined && expectedTotal !== data.totalFound) {
          // The board changed while paging. Never splice two inventories.
          if (!retryDrift)
            throw new Error('Incomplete SmartRecruiters pagination');
          await new Promise((resolve) => setTimeout(resolve, 1000));
          return collectSource(
            source,
            fetcher,
            config,
            onInline,
            false,
            maximumResults,
          );
        }
        expectedTotal = data.totalFound;
        for (const value of data.content as unknown[]) {
          const job = objectField(value);
          if (job.visibility && job.visibility !== 'PUBLIC') continue;
          if (
            job.company &&
            String(objectField(job.company).identifier).toLowerCase() !==
              config.board.toLowerCase()
          )
            throw new Error('Posting employer differs from registered board');
          postings.push(smartPosting(config.board, job));
        }
        if (offset + data.content.length >= expectedTotal) break;
      }
      total = expectedTotal ?? -1;
    }
    if (
      total !== postings.length ||
      new Set(postings.map((posting) => posting.id)).size !== total
    ) {
      throw new Error('Feed count or IDs did not reconcile');
    }
    return {
      source,
      collectedAt: new Date().toISOString(),
      complete: true,
      postings,
    };
  } catch (error) {
    return {
      source,
      collectedAt: new Date().toISOString(),
      complete: false,
      postings: [],
      error: error instanceof Error ? error.message : 'Feed failed',
    };
  }
}

type Status =
  | 'pending verification'
  | 'active'
  | 'stale'
  | 'closed'
  | 'archived'
  | 'held';
export interface EligibilityReview {
  sourceUrl: string;
  applicationUrl: string;
  applicationsOpen: true;
  policyClear: true;
  verifiedAt: string;
  evidence: string;
  countries: string[];
  educationStages: UniversityStage[];
  requiresCompletedDoctorate: boolean;
  programmeType: OpportunityType;
  requiredQualifications?: string;
  graduationWindow?: string;
  studyYear?: string;
  deadline?: string;
}

export interface ReviewObservation {
  posting: Posting;
  revision: string;
  firstSeen: string;
  lastSeen: string;
  status: Status;
  missingSince?: string;
  needsClosureCheck?: boolean;
  eligibilityReview?: EligibilityReview;
  lifecycleDecision?: { kind: string; evidence: string; at: string };
  history: { at: string; revision: string; posting: Posting }[];
}
export interface SourceState {
  lastRun?: string;
  lastSuccess?: string;
  error?: string;
  inventory?: string[];
  inventoryScope?: string;
  observations: ReviewObservation[];
}

// Shared positive evidence. Only a complete board can infer a missing posting.
export function mergeObservations(
  known: Map<string, ReviewObservation>,
  incoming: Map<string, Posting>,
  lastRun: string,
) {
  for (const [id, posting] of incoming) {
    const previous = known.get(id);
    const revision = digest(JSON.parse(JSON.stringify(posting)));
    const unchanged = previous?.revision === revision;
    const history = unchanged
      ? previous.history
      : [...(previous?.history ?? []), { at: lastRun, revision, posting }];
    const preserveStatus =
      previous &&
      (['closed', 'archived', 'held'].includes(previous.status) ||
        (unchanged && previous.status !== 'stale'));
    known.set(id, {
      ...previous,
      posting,
      revision,
      history,
      firstSeen: previous?.firstSeen ?? lastRun,
      lastSeen: lastRun,
      status: preserveStatus ? previous.status : 'pending verification',
      eligibilityReview: unchanged ? previous?.eligibilityReview : undefined,
      missingSince: undefined,
      needsClosureCheck: undefined,
    });
  }
}

export function reconcileSource(
  state: SourceState,
  snapshot: Snapshot,
  selected?: ReadonlySet<string>,
): SourceState {
  if (
    state.lastRun &&
    Date.parse(snapshot.collectedAt) <= Date.parse(state.lastRun)
  )
    return state;
  const lastRun = snapshot.collectedAt;
  const formerlyVisible =
    state.inventory ??
    state.observations
      .filter(
        (row) =>
          !row.missingSince && !['archived', 'closed'].includes(row.status),
      )
      .map((row) => row.posting.id);
  // Keep every published, reviewed or explicitly decided record. Historical
  // posting revisions are already stored in the append-only private audit.
  const retained = selected
    ? state.observations.filter(
        (row) =>
          selected.has(row.posting.id) ||
          row.eligibilityReview ||
          row.lifecycleDecision ||
          ['active', 'archived', 'closed', 'held'].includes(row.status),
      )
    : state.observations;
  const compact = selected
    ? { ...state, observations: retained, inventory: formerlyVisible }
    : state;
  if (!snapshot.complete)
    return {
      ...compact,
      lastRun,
      error: snapshot.error ?? 'Partial source run',
    };
  const incoming = new Map(
    snapshot.postings.map((posting) => [posting.id, posting]),
  );
  if (incoming.size !== snapshot.postings.length)
    return { ...compact, lastRun, error: 'Duplicate feed identity' };
  const known = new Map(retained.map((row) => [row.posting.id, row]));
  const negative = new Set(snapshot.subscription?.negatives);
  // On migration compare only IDs still under observation, never an entire
  // worldwide inventory against a set of student queries.
  const comparable =
    state.inventoryScope === snapshot.subscription?.scope
      ? formerlyVisible
      : formerlyVisible.filter((id) => negative.has(id) || incoming.has(id));
  const missing = comparable.filter((id) => !incoming.has(id)).length;
  // A validated one-vacancy Teamtailor channel can legitimately become empty.
  // It still needs a second healthy observation and a direct closure check.
  const singleTeamtailorVacancy =
    formerlyVisible.length === 1 &&
    sources[snapshot.source]?.provider === 'teamtailor';
  if (
    (snapshot.subscription &&
      negative.size >= 5 &&
      negative.size * 2 >= snapshot.subscription.tracked) ||
    (comparable.length > 0 &&
      ((incoming.size === 0 && !singleTeamtailorVacancy) ||
        (missing >= 5 && missing * 2 >= comparable.length)))
  ) {
    return {
      ...compact,
      lastRun,
      error: 'Possible mass removal. Review source health.',
    };
  }

  const relevant = selected
    ? new Map([...incoming].filter(([id]) => selected.has(id) || known.has(id)))
    : incoming;
  mergeObservations(known, relevant, lastRun);

  for (const [id, row] of known) {
    if (incoming.has(id) || ['closed', 'archived', 'held'].includes(row.status))
      continue;
    if (snapshot.subscription && !negative.has(id)) {
      // An old candidate falling outside search scope has no new closure evidence.
      if (row.needsClosureCheck)
        known.set(id, { ...row, needsClosureCheck: false });
      continue;
    }
    const missingSince = row.missingSince ?? lastRun;
    known.set(id, {
      ...row,
      status: 'stale',
      missingSince,
      needsClosureCheck:
        Date.parse(lastRun) - Date.parse(missingSince) >= 86_400_000,
    });
  }
  return {
    lastRun,
    lastSuccess: lastRun,
    observations: [...known.values()],
    ...(selected ? { inventory: [...incoming.keys()] } : {}),
    ...(snapshot.subscription
      ? { inventoryScope: snapshot.subscription.scope }
      : {}),
  };
}

/** A healthy feed and a direct, authoritative negative lookup are independent checks. */
export async function confirmMissingPostings(
  state: SourceState,
  source: SourceId,
  fetcher = fetch,
  published = new Set<string>(),
): Promise<SourceState> {
  if (state.error || !state.lastSuccess) return state;
  const config = sources[source];
  const candidates = state.observations
    .filter((row) => row.needsClosureCheck && row.status === 'stale')
    .sort(
      (a, b) =>
        Number(published.has(b.posting.id)) -
        Number(published.has(a.posting.id)),
    )
    .slice(0, 8);
  const closed = new Set<string>();
  for (const row of candidates) {
    const id = encodeURIComponent(row.posting.id);
    const board = encodeURIComponent(config.board);
    const apiUrl =
      config.provider === 'greenhouse'
        ? `https://boards-api.greenhouse.io/v1/boards/${board}/jobs/${id}`
        : config.provider === 'smartrecruiters'
          ? `https://api.smartrecruiters.com/v1/companies/${board}/postings/${id}`
          : config.provider === 'teamtailor'
            ? row.posting.sourceUrl
            : undefined;
    // Providers with no verified detail route stay in the closure review queue.
    if (!apiUrl) continue;
    try {
      const response = await fetcher(apiUrl, {
        redirect: 'manual',
        signal: AbortSignal.timeout(5_000),
      });
      if (config.provider === 'smartrecruiters' && response.ok) {
        const detail = objectField(await response.json());
        if (
          detail.id === row.posting.id &&
          textField(objectField(detail.company).identifier).toLowerCase() ===
            config.board.toLowerCase() &&
          detail.active === false
        )
          closed.add(row.posting.id);
        continue;
      }
      await response.body?.cancel();
      if (response.status === 404 || response.status === 410)
        closed.add(row.posting.id);
    } catch {
      // A failed lookup supplies no closure evidence.
    }
  }
  if (!closed.size) return state;
  return {
    ...state,
    observations: state.observations.map((row) =>
      closed.has(row.posting.id)
        ? reviewClosure(
            row,
            {
              kind: 'absence-confirmed',
              evidence:
                'Two complete separated board checks and authoritative ATS detail confirmed inactive or unavailable (404/410).',
            },
            state.lastSuccess!,
          )
        : row,
    ),
  };
}

export function approveObservation(
  row: ReviewObservation,
  review: EligibilityReview,
  now: string,
): ReviewObservation {
  const url = new URL(review.applicationUrl);
  const source = new URL(row.posting.sourceUrl);
  const age = Date.parse(now) - Date.parse(review.verifiedAt);
  if (
    row.posting.triage?.reason === 'excluded-role' ||
    (row.posting.applicationUrl &&
      review.applicationUrl !== row.posting.applicationUrl) ||
    review.sourceUrl !== row.posting.sourceUrl ||
    url.protocol !== 'https:' ||
    url.hostname !== source.hostname ||
    url.username ||
    url.password ||
    url.port ||
    !(
      url.pathname === source.pathname ||
      url.pathname.startsWith(source.pathname + '/')
    ) ||
    review.applicationsOpen !== true ||
    review.policyClear !== true ||
    !Number.isFinite(age) ||
    age < 0 ||
    age > 86_400_000 ||
    !review.evidence?.trim() ||
    !OPPORTUNITY_TYPES.includes(review.programmeType) ||
    !Array.isArray(review.countries) ||
    review.countries.length === 0 ||
    review.countries.some((code) => countryCode(code) !== code) ||
    !Array.isArray(review.educationStages) ||
    review.educationStages.length === 0 ||
    !review.educationStages.every(universityStage) ||
    typeof review.requiresCompletedDoctorate !== 'boolean' ||
    (review.requiresCompletedDoctorate &&
      review.educationStages.some(
        (stage) => stage !== 'Graduate / Early Career',
      ))
  ) {
    throw new Error(
      'Review requires current, listing-specific evidence and matching university eligibility',
    );
  }
  if (
    review.deadline &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(review.deadline) ||
      !Number.isFinite(Date.parse(review.deadline)) ||
      new Date(review.deadline).toISOString().slice(0, 10) !==
        review.deadline ||
      review.deadline < now.slice(0, 10))
  )
    throw new Error('Invalid or expired verified deadline');
  if (row.status !== 'pending verification')
    throw new Error('Restore or re-verify the record before approving');
  return { ...row, eligibilityReview: review, status: 'active' };
}

export function expireReviewed(state: SourceState, now: string): SourceState {
  let changed = false;
  const observations = state.observations.map((row) => {
    const deadline = row.eligibilityReview?.deadline;
    if (
      !deadline ||
      deadline >= now.slice(0, 10) ||
      !['active', 'stale'].includes(row.status)
    )
      return row;
    changed = true;
    return reviewClosure(row, { kind: 'deadline', evidence: deadline }, now);
  });
  return changed ? { ...state, observations } : state;
}

export function reviewClosure(
  row: ReviewObservation,
  decision: {
    kind:
      | 'explicit-closure'
      | 'absence-confirmed'
      | 'deadline'
      | 'restore'
      | 'hold'
      | 'archive';
    evidence: string;
  },
  now: string,
) {
  if (!decision.evidence.trim())
    throw new Error('Record authoritative evidence or a restoration reason');
  if (decision.kind === 'absence-confirmed' && !row.needsClosureCheck)
    throw new Error('Two separated complete source checks required');
  const status: Status =
    decision.kind === 'restore'
      ? 'pending verification'
      : decision.kind === 'hold'
        ? 'held'
        : decision.kind === 'archive'
          ? 'archived'
          : 'closed';
  if (status === 'archived' && row.status !== 'closed')
    throw new Error('Close the observation before archiving');
  return {
    ...row,
    status,
    missingSince: undefined,
    needsClosureCheck: undefined,
    lifecycleDecision: { ...decision, at: now },
  };
}
