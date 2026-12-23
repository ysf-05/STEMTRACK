// Employer leads only. No database import, live heartbeat or closure evidence.
import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { opportunityRoleCategory } from '../../lib/opportunities/role-category.ts';
import { earlyCareerTitle, ethicalReview } from './eligibility-evidence.mjs';
import { discoverBoards, recruitmentLinks } from './discover-boards.mjs';
import { sources } from './employer-sources.ts';
import employers from './discovery-employers.json' with { type: 'json' };

// Employer-confirmed tenant. These are discovery signals only. The XML
// language selector is not country, translation or application evidence.
const personio = [
  {
    employer: '1KOMMA5°',
    board: '1komma5grad',
    homepage: 'https://1komma5.com/de/ueber-uns/jobs/',
  },
];
const channels = ['www.arbeitnow.co.uk', 'www.arbeitnow.com'];
const clean = (text) => text.normalize('NFKC').replace(/\s+/g, ' ').trim();
const key = (value) =>
  clean(value)
    .toLowerCase()
    .replace(/[.,]+$/, '')
    .replace(/\s+(?:inc|ltd|limited|plc|gmbh|llc|corp)$/, '');
const registered = new Set(
  Object.values(sources).map((source) => key(source.employer)),
);
const safeName = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} &+.'’(),-]{1,85}$/u;
const student =
  /\b(?:werkstudent\w*|praktik(?:um|ant\w*)|pflichtpraktikum|working student|studentisch\w*|trainee|undergraduate|summer placement|placement year)\b/i;
const reject =
  /\b(?:senior|principal|manager|director|lead|staff engineer|high school|school leaver|sales|marketing|human resources|finance|finanz\w*|versicherung\w*|banking|bank|trading|defen[sc]e|r[üu]stung\w*|ausbildung|vertrieb\w*|recruiting|personalwesen)\b/i;
const extra = [
  ['health', /biomed|mediz|pharma|health|biotech|genomics|molekular/i],
  [
    'sustainability',
    /energie|energy|klima|climate|sustainab|nachhaltig|umwelt|environment|solar|battery|batterie/i,
  ],
  [
    'research',
    /labor|chem|forschung|research|physi[ck]|scient|analytische|material|biolog|wissenschaf/i,
  ],
  ['consulting', /consulting|beratung|strateg[yi]/i],
  [
    'technology',
    /\b(?:AI|KI|IT|ML|UX|data|cloud|software\w*|cyber\w*|daten\w*|informatik\w*|analyt\w*|devops|programmierung)\b/i,
  ],
  ['engineering', /ingenieur|engineering|elektro|maschinenbau|technik|robot/i],
];
export function leadCategory(title) {
  return (
    opportunityRoleCategory({ title, summary: '' }) ??
    extra.find(([, pattern]) => pattern.test(title))?.[0]
  );
}

// Bound decompressed bytes as well as page count. Never follow application
// links, arbitrary pagination URLs or employer domains supplied by a feed.
async function limitedText(response, limit) {
  const chunks = [];
  let length = 0;
  for await (const part of response.body) {
    length += part.length;
    if (length > limit) throw Error('size limit');
    chunks.push(part);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export async function scanLeads(
  fetcher = fetch,
  wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  { githubRunner = false } = {},
) {
  const seen = new Set(),
    groups = new Map(),
    reports = [];
  for (const host of channels) {
    const report = {
      host,
      pages: 0,
      raw: 0,
      duplicates: 0,
      early: 0,
      excluded: 0,
      matched: 0,
      connected: 0,
      leads: 0,
    };
    reports.push(report);
    // The UK endpoint denied the hosted runner. Do not retry it from CI.
    if (githubRunner && host === 'www.arbeitnow.co.uk') {
      report.skipped = 'Paused after HTTP 403 on GitHub';
      continue;
    }
    const base = 'https://' + host + '/api/job-board-api';
    try {
      for (let page = 1; page <= 3; page++) {
        if (page > 1) await wait(1000);
        const response = await fetcher(
          page === 1 ? base : base + '?page=' + page,
          { redirect: 'error', signal: AbortSignal.timeout(18000) },
        );
        if (!response.ok) {
          report.failure = 'HTTP ' + response.status;
          break;
        }
        const data = JSON.parse(await limitedText(response, 8_000_000));
        if (!Array.isArray(data.data) || data.data.length > 500)
          throw Error('invalid response');
        report.pages++;
        report.raw += data.data.length;
        for (const row of data.data) {
          if (
            typeof row?.company_name !== 'string' ||
            typeof row.title !== 'string' ||
            row.title.length > 300
          )
            continue;
          const employer = clean(row.company_name),
            title = clean(row.title);
          if (!safeName.test(employer) || !key(employer)) continue;
          // Conservative cross-board deduplication for employer prioritisation.
          // Different cities for one title should not multiply the demand score.
          const identity = key(employer) + '|' + title.toLowerCase();
          if (seen.has(identity)) {
            report.duplicates++;
            continue;
          }
          seen.add(identity);
          if (!earlyCareerTitle.test(title) && !student.test(title)) continue;
          report.early++;
          const text =
            typeof row.description === 'string'
              ? row.description.slice(0, 40000).replace(/<[^>]+>/g, ' ')
              : '';
          if (
            reject.test(employer + ' ' + title) ||
            ethicalReview(title, text, text, { companyName: employer })
          ) {
            report.excluded++;
            continue;
          }
          const category = leadCategory(title);
          if (!category) continue;
          report.matched++;
          if (registered.has(key(employer))) {
            report.connected++;
            continue;
          }
          report.leads++;
          const group = groups.get(key(employer)) ?? {
            employer,
            roles: 0,
            categories: [],
            channels: [],
            boardHints: [],
          };
          // A provider link is a hint for review, not employer ownership.
          // Never request an origin or a tenant from an aggregator payload.
          for (const { provider, board } of recruitmentLinks(
            String(row.description ?? '')
              .slice(0, 40000)
              .replaceAll('&quot;', '"'),
          )) {
            if (!/^[a-z0-9_-]{1,80}$/i.test(board) || provider === 'workday')
              continue;
            const hint = provider + '/' + board;
            if (group.boardHints.length < 3 && !group.boardHints.includes(hint))
              group.boardHints.push(hint);
          }
          group.roles++;
          if (!group.categories.includes(category))
            group.categories.push(category);
          if (!group.channels.includes(host)) group.channels.push(host);
          groups.set(key(employer), group);
        }
        if (!data.links?.next || !data.data.length) break;
        const next = new URL(data.links.next, base);
        if (
          next.origin + next.pathname !== base ||
          next.searchParams.get('page') !== String(page + 1)
        )
          throw Error('invalid pagination');
      }
    } catch {
      report.failure = 'transport, pagination or response error';
    }
  }
  const rank = (x) =>
    x.categories.some((category) => category !== 'engineering') ? 1 : 0;
  const queue = [...groups.values()].sort(
    (a, b) =>
      rank(b) - rank(a) ||
      b.categories.length - a.categories.length ||
      b.roles - a.roles ||
      a.employer.localeCompare(b.employer),
  );
  return { reports, queue };
}

export function discoverySeeds(queue, now = new Date()) {
  const priority = new Set(queue.map((row) => key(row.employer)));
  // All verified seed pages have a bounded revisit interval, including
  // employers with a second student board. Never construct a domain from a name.
  const candidates = employers.filter(
    (row) => !ethicalReview('', '', '', { companyName: row.employer }),
  );
  const offset =
    (Math.floor(now.getTime() / 604800000) * 12) % candidates.length;
  const rotation = [
    ...candidates.slice(offset),
    ...candidates.slice(0, offset),
  ].slice(0, 12);
  return [
    ...new Set([
      ...candidates.filter((x) => priority.has(key(x.employer))).slice(0, 4),
      ...rotation,
    ]),
  ];
}

export function allowedPageFetcher(seeds, fetcher = fetch) {
  const approved = new Set(seeds.map((seed) => seed.homepage));
  const rules = new Map();
  const request = (url, options = {}) =>
    fetcher(url, {
      ...options,
      redirect: 'manual',
      signal: AbortSignal.timeout(10000),
      headers: {
        'User-Agent': 'STEMTRACK discovery (+https://stemtrack.org/contact)',
      },
    });
  return async (homepage, options) => {
    const url = new URL(homepage);
    if (
      !approved.has(homepage) ||
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port
    )
      throw Error('unapproved origin');
    if (!rules.has(url.origin)) {
      rules.set(url.origin, null);
      const robots = await request(url.origin + '/robots.txt');
      if (
        robots.ok &&
        robots.headers.get('content-type')?.includes('text/plain')
      ) {
        const lines = (await limitedText(robots, 500000))
          .split(/\r?\n/)
          .map((line) => line.split('#')[0].trim());
        const disallow = lines
          .filter((line) => /^disallow\s*:/i.test(line))
          .map((line) => line.slice(line.indexOf(':') + 1).trim())
          .filter(Boolean);
        if (
          !disallow.some((path) => /[*$]/.test(path)) &&
          !lines.some((line) => /^crawl-delay/i.test(line))
        )
          rules.set(url.origin, disallow);
      }
    }
    const blocked = rules.get(url.origin);
    if (
      !blocked ||
      blocked.some((path) => (url.pathname + url.search).startsWith(path))
    )
      throw Error('policy review');
    const response = await request(homepage, options);
    if (!response.ok) return response;
    return new Response(await limitedText(response, 3000000), {
      headers: { 'content-type': response.headers.get('content-type') ?? '' },
    });
  };
}

// Read only the scalar fields needed for triage. Never expand entities, read
// HTML instructions or dereference an application URL from a response.
export function personioSignals(xml, board) {
  if (
    !/^[a-z0-9-]+$/.test(board) ||
    !/^\s*(?:<\?xml[^>]*>\s*)?<workzag-jobs>[\s\S]*<\/workzag-jobs>\s*$/.test(
      xml,
    ) ||
    /<!DOCTYPE|<!ENTITY/i.test(xml)
  )
    throw Error('Unexpected Personio XML');
  const records = xml.split('<position>').slice(1);
  if (
    !records.length ||
    records.length > 3000 ||
    records.length !== xml.split('</position>').length - 1
  )
    throw Error('Unexpected Personio count');
  const ids = new Set();
  let students = 0,
    shortlist = 0;
  const categories = {};
  for (const record of records) {
    const position = record
      .split('</position>')[0]
      .replace(/<jobDescriptions>[\s\S]*?<\/jobDescriptions>/g, '');
    const value = (tag) => {
      const parts = position.split('<' + tag + '>');
      if (parts.length !== 2 || !parts[1].includes('</' + tag + '>'))
        throw Error('Missing Personio field');
      return parts[1]
        .split('</' + tag + '>')[0]
        .replaceAll('&amp;', '&')
        .trim();
    };
    const id = value('id');
    if (
      !/^\d+$/.test(id) ||
      ids.has(id) ||
      value('applyUrl') !== 'https://' + board + '.jobs.personio.de/job/' + id
    )
      throw Error('Unverified Personio identity');
    ids.add(id);
    if (!['intern', 'working_student'].includes(value('employmentType')))
      continue;
    students++;
    const title = value('name');
    if (
      reject.test(title) ||
      /\b(?:CFO|FP&A|accounting)\b/i.test(title) ||
      ethicalReview(title, '', '')
    )
      continue;
    const category = leadCategory(title);
    if (!category) continue;
    shortlist++;
    categories[category] = (categories[category] ?? 0) + 1;
  }
  return { raw: ids.size, students, shortlist, categories };
}

export async function checkPersonio(fetcher = fetch) {
  const results = [];
  for (const seed of personio) {
    try {
      const response = await fetcher(
        'https://' + seed.board + '.jobs.personio.de/xml?language=en',
        { redirect: 'error', signal: AbortSignal.timeout(15000) },
      );
      if (
        !response.ok ||
        !response.headers.get('content-type')?.includes('xml')
      )
        throw Error('Personio feed unavailable');
      results.push({
        ...seed,
        ...personioSignals(await limitedText(response, 6000000), seed.board),
      });
    } catch {
      results.push({ ...seed, failure: 'Personio feed needs review' });
    }
  }
  return results;
}

export async function discoveryScan(fetcher = fetch, now = new Date()) {
  const { reports, queue } = await scanLeads(fetcher, undefined, {
    githubRunner: process.env.GITHUB_ACTIONS === 'true',
  });
  const seeds = discoverySeeds(queue, now);
  const result = await discoverBoards(
    seeds,
    fetcher,
    allowedPageFetcher(seeds, fetcher),
  );
  return {
    checkedAt: result.checkedAt,
    reports,
    queue,
    employersChecked: seeds.length,
    specialist: await checkPersonio(fetcher),
    boards: result.queue,
  };
}

// Summaries appear on a public repository. No listing text, IDs, untrusted
// links or provider errors are emitted. The local report is ephemeral on CI.
export function discoverySummary(result) {
  const lines = [
    '### Employer discovery',
    'Source signals from [Arbeitnow UK](https://www.arbeitnow.co.uk/) and [Arbeitnow](https://www.arbeitnow.com/). These are unverified employer leads. No catalogue writes.',
    '',
    '| Channel | Rows | Duplicate titles | Early career | Policy holds | STEM signals | Already connected | Unconnected | Status |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---|',
  ];
  for (const r of result.reports)
    lines.push(
      '| ' +
        [
          r.host,
          r.raw,
          r.duplicates,
          r.early,
          r.excluded,
          r.matched,
          r.connected,
          r.leads,
          r.failure ?? r.skipped ?? 'OK',
        ].join(' | ') +
        ' |',
    );
  lines.push('', '#### Employers to verify (' + result.queue.length + ')');
  for (const row of result.queue.slice(0, 40))
    lines.push(
      '- ' +
        row.employer.replaceAll('&', '&amp;').replaceAll('.', '&#46;') +
        ' · ' +
        row.categories.join(', ') +
        ' · ' +
        row.roles +
        ' signals' +
        (row.boardHints.length
          ? ' · unverified board ' + row.boardHints.join(', ')
          : ''),
    );
  lines.push(
    '',
    '#### Official careers pages (' + result.employersChecked + ')',
  );
  for (const row of result.boards) {
    const board = /^[a-z0-9_-]{1,80}$/i.test(row.board ?? '')
      ? ' · ' + row.provider + ' / ' + row.board
      : '';
    lines.push(
      '- [' +
        row.employer +
        '](' +
        row.homepage +
        ')' +
        board +
        ' · ' +
        row.status +
        (row.raw != null
          ? ' · ' + row.shortlist + ' shortlisted of ' + row.raw
          : ''),
    );
  }
  for (const feed of result.specialist ?? []) {
    lines.push(
      '- [' +
        feed.employer +
        '](' +
        feed.homepage +
        ') · Personio · ' +
        (feed.failure ??
          feed.shortlist +
            ' STEM title signals from ' +
            feed.students +
            ' internships and working-student positions across ' +
            feed.raw +
            ' listings. Language, country, eligibility and application checks pending.'),
    );
  }
  return lines.join('\n') + '\n';
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await discoveryScan();
  const dir = 'artifacts/source-discovery';
  await mkdir(dir, { recursive: true });
  await writeFile(dir + '/discovery.json', JSON.stringify(result, null, 2));
  if (process.env.GITHUB_STEP_SUMMARY)
    await appendFile(process.env.GITHUB_STEP_SUMMARY, discoverySummary(result));
  console.log(
    JSON.stringify({
      reports: result.reports,
      specialist: result.specialist,
      employers: result.queue.length,
      checked: result.employersChecked,
      candidates: result.queue
        .slice(0, 40)
        .map((x) => [x.employer, x.categories, x.roles]),
      confirmedBoards: result.boards
        .filter((x) => x.status === 'verify ownership and approve')
        .map((x) => [x.employer, x.provider, x.board, x.raw, x.shortlist]),
    }),
  );
  if (
    result.reports.some((row) => row.failure) ||
    result.specialist.some((row) => row.failure) ||
    result.boards.every((row) => row.status === 'careers-page check failed')
  )
    process.exitCode = 1;
}
