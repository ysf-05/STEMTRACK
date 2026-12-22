// Prepare local candidates only. Editorial review and a fresh application check still precede publication.
// usage: local-additions.mjs CURRENT_PUBLIC_JSON OUTPUT_JSON [source keys...]
import { createHash } from 'node:crypto';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { toPublicOpportunity } from '../../lib/opportunities/schema.ts';
import { assertPublicSnapshot } from '../../lib/opportunities/record-contract.ts';
import { isCurrentPublicOpportunity } from '../../lib/opportunities/discovery.ts';
import { verifyApplicationRoute } from './application-route.mjs';
import { classifyDetail } from './smart-detail-review.mjs';
import { sourceCandidate } from './source-promotion.ts';
import { sources } from './source-pilot.ts';
import { decodeEntities, workdaySites } from './workday-feed.ts';

const directory = process.env.STEMTRACK_SYNC_ARTIFACTS ?? 'artifacts/backfill';
const json = async (path) => JSON.parse(await readFile(path, 'utf8'));
const link = (value) => {
  const url = new URL(value);
  // Workday serves one requisition under several locale and location paths.
  const requisition = url.hostname.endsWith('.myworkdayjobs.com')
    ? url.pathname.match(
        /_([A-Za-z]*-?\d[\w]*(?:-\d{4,})?)(?:-\d{1,2})?\/?$/,
      )?.[1]
    : undefined;
  if (requisition) return (url.hostname + '/' + requisition).toLowerCase();
  return (url.origin + url.pathname).toLowerCase().replace(/\/$/, '');
};
/** SmartRecruiters gives lower-case country codes after the city. */
export const readableLocation = (text, country) =>
  text
    .replace(/, (?:gb|us|ca|de|fr|ae|sa)$/, ', ' + country)
    .replace(/,\s*,/g, ',');
const roleKey = (item) =>
  [
    item.companyName,
    item.title,
    // Workday repeats one role per site; keep one entry for each country.
    item.sourceUrl.includes('.myworkdayjobs.com/')
      ? item.locationDetails?.map((place) => place.country).join(' ')
      : readableLocation(
          item.locationDisplayText ?? '',
          item.locationDetails?.[0]?.country ?? '',
        ),
  ]
    .join('|')
    .toLowerCase()
    .replace(/[^a-z0-9|]+/g, ' ');

/** Feed rows that are not already in the catalogue by ID, URL or role. */
export function netNew(current, candidates) {
  const ids = new Set(current.map((item) => item.id));
  const slugs = new Set(current.map((item) => item.slug));
  const links = new Set(current.map((item) => link(item.sourceUrl)));
  const roles = new Set(current.map(roleKey));
  const accepted = [];
  for (const item of candidates) {
    if (
      ids.has(item.id) ||
      slugs.has(item.slug) ||
      links.has(link(item.sourceUrl)) ||
      roles.has(roleKey(item))
    )
      continue;
    ids.add(item.id);
    slugs.add(item.slug);
    links.add(link(item.sourceUrl));
    roles.add(roleKey(item));
    accepted.push(item);
  }
  return accepted;
}

// A branded tenant alone is insufficient. Require a direct job board link in
// the official careers page. A challenge or JS-only page leaves the board held.
export function employerLinksBoard(html, site) {
  for (const match of html.matchAll(
    /<a\s[^>]*?\bhref\s*=\s*["']([^"'<>]+)["']/gi,
  )) {
    try {
      const url = new URL(match[1], site.homepage);
      if (
        url.origin === 'https://' + site.host + '.myworkdayjobs.com' &&
        url.pathname.split('/').includes(site.site)
      )
        return true;
    } catch {
      continue;
    }
  }
  return false;
}
async function confirmedWorkday(site) {
  try {
    const response = await fetch(site.homepage, {
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    return response.ok && employerLinksBoard(await response.text(), site);
  } catch {
    return false;
  }
}

export async function reviewFeed(key, now = new Date(), current = []) {
  const snapshot = await json(`${directory}/${key}.json`);
  const held = {};
  const evidence = new Map();
  const accepted = [];
  if (
    snapshot.source !== key ||
    !Number.isFinite(Date.parse(snapshot.collectedAt)) ||
    Date.parse(snapshot.collectedAt) > now.getTime() ||
    !(
      snapshot.complete ||
      (Object.hasOwn(workdaySites, key) &&
        snapshot.scope === 'search' &&
        snapshot.additionsAvailable)
    ) ||
    now.getTime() - Date.parse(snapshot.collectedAt) > 3_600_000
  )
    return { accepted, evidence, held: { 'feed unavailable or expired': 1 } };
  if (
    Object.hasOwn(workdaySites, key) &&
    !(await confirmedWorkday(workdaySites[key]))
  )
    return {
      accepted,
      evidence,
      held: { 'employer board link unconfirmed': snapshot.postings.length },
    };
  const review = async (posting) => {
    const path = `${directory}/${key}-${posting.id}.json`;
    try {
      const years = posting.title.match(/\b20\d{2}\b/g)?.map(Number) ?? [];
      const intake = now.getUTCFullYear() + (now.getUTCMonth() > 9 ? 1 : 0);
      if (years.length && Math.max(...years) < intake)
        throw Error('past intake year');
      if ((await stat(path)).mtimeMs < Date.parse(snapshot.collectedAt)) return;
      const detail = await json(path);
      if (detail.inline?.description)
        detail.inline.description = decodeEntities(
          detail.inline.description,
        ).replaceAll('&nbsp;', ' ');
      if (/\bmarketing intern/i.test(posting.title))
        throw Error('commercial role review');
      const descriptionDigest = createHash('sha256')
        .update(JSON.stringify(detail.inline ?? detail.jobAd.sections))
        .digest('hex');
      const observation = {
        posting: { ...posting, descriptionDigest },
        status: 'pending verification',
        firstSeen: snapshot.collectedAt,
        lastSeen: snapshot.collectedAt,
        revision: descriptionDigest,
      };
      const { row, copy } = classifyDetail(
        key,
        observation,
        detail,
        now.toISOString(),
        { allStages: true },
      );
      const item = toPublicOpportunity(
        sourceCandidate(key, row, copy, now).record,
      );
      const words = String(detail.inline?.description ?? '');
      const language =
        (words.match(/\b(?:vous|dans|pour|une|les|avec)\b/gi)?.length ?? 0) > 15
          ? 'French'
          : (words.match(/\b(?:und|der|die|mit|für|eine?)\b/gi)?.length ?? 0) >
              15
            ? 'German'
            : undefined;
      const notes = item?.eligibilityNotes?.join(' ') ?? '';
      if (
        /\b(?:AAS|associate[’']?s degree)\b/i.test(notes) &&
        !/bachelor|\bBSc?\b|master/i.test(notes)
      )
        throw Error('below undergraduate degree level');
      if (item && language)
        item.languageRequirements = [
          `The employer’s advert is in ${language}.`,
        ];
      if (item)
        item.locationDisplayText = readableLocation(
          item.locationDisplayText,
          item.locationDetails[0].country,
        );
      if (!item || !isCurrentPublicOpportunity(item, now))
        throw Error('not eligible for active discovery');
      // Known roles need no further requests to the employer.
      if (!netNew(current, [item]).length) throw Error('already in catalogue');
      const applicationRoute = await verifyApplicationRoute(
        key,
        row.posting,
        detail,
      );
      accepted.push(item);
      evidence.set(item.id, {
        source: key,
        checkedAt: snapshot.collectedAt,
        contentSha256: descriptionDigest,
        applicationRoute,
        ...(Object.hasOwn(workdaySites, key)
          ? { careersPageLink: 'confirmed' }
          : {}),
      });
    } catch (error) {
      if (error.code !== 'ENOENT')
        held[error.message] = (held[error.message] ?? 0) + 1;
    }
  };
  for (let index = 0; index < snapshot.postings.length; index += 12)
    await Promise.all(snapshot.postings.slice(index, index + 12).map(review));
  return { accepted, evidence, held };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [currentPath, output, ...requested] = process.argv.slice(2);
  if (!currentPath || !output || currentPath === output)
    throw Error('Provide the current snapshot and a separate output path');
  const current = await json(currentPath);
  const keys = requested.length
    ? requested
    : [...Object.keys(sources), ...Object.keys(workdaySites)];
  const reviewed = [];
  for (const key of keys) {
    if (!Object.hasOwn(sources, key) && !Object.hasOwn(workdaySites, key))
      throw Error('Unknown source');
    try {
      reviewed.push([key, await reviewFeed(key, new Date(), current)]);
    } catch (error) {
      reviewed.push([
        key,
        { accepted: [], evidence: new Map(), held: { [error.message]: 1 } },
      ]);
    }
  }
  const additions = netNew(
    current,
    reviewed.flatMap(([, result]) => result.accepted),
  );
  assertPublicSnapshot([...current, ...additions]);
  await writeFile(output, JSON.stringify(additions, null, 1));
  const added = new Set(additions.map((item) => item.id));
  await writeFile(
    output.replace(/\.json$/, '') + '-evidence.json',
    JSON.stringify(
      Object.fromEntries(
        reviewed.flatMap(([, result]) =>
          [...result.evidence].filter(([id]) => added.has(id)),
        ),
      ),
      null,
      1,
    ),
  );
  for (const [key, { accepted, held }] of reviewed)
    console.log(
      JSON.stringify({ source: key, accepted: accepted.length, held }),
    );
  console.log(
    JSON.stringify({ current: current.length, added: additions.length }),
  );
}
