import programmes from '../../data/programme-watch.json' with { type: 'json' };
import { allowedPageFetcher } from './monitored-pages.ts';
import type { SharedSnapshotStore } from './snapshot-cache.ts';

export const watchKey = 'programme-watch:v1';
export const interval = 30 * 60 * 1000;
export const states = [
  'dates',
  'closed',
  'upcoming',
  'announced',
  'watch',
  'unavailable',
] as const;
export type ProgrammeCheck = {
  at: number;
  state: (typeof states)[number];
  deadline?: string;
  opens?: string;
};
export type ProgrammeChecks = Record<string, ProgrammeCheck>;
export type Programme = (typeof programmes)[number];

// Only interpret dates with an explicit application label. Never extrapolate
// next year's window from an earlier cohort. Dates are calendar days, not
// promises about a closing time, so defer to the host on the day itself.
function parseDay(value: string) {
  const words = value
    .replace(/(\d)(?:st|nd|rd|th)\b/gi, '$1')
    .replaceAll(',', '')
    .split(' ');
  const stamp = Date.parse(words.join(' ') + ' UTC');
  if (!Number.isFinite(stamp)) return null;
  const date = new Date(stamp);
  if (date.getUTCDate() !== Number(words.find((s) => /^\d{1,2}$/.test(s))))
    return null;
  return date.toISOString().slice(0, 10);
}
const month =
  '(?:January|February|March|April|May|June|July|August|September|October|November|December)';
const num = '\\d{1,2}(?:st|nd|rd|th)?';
const day =
  '((?:' +
  num +
  ' (?:of )?' +
  month +
  '|' +
  month +
  ' ' +
  num +
  '),? 20\\d{2})\\b';
function labelledDate(text: string, label: string) {
  const pattern = new RegExp(
    '(?:' +
      label +
      ')\\s*(?:is|are)?\\s*[:–-]?\\s*(?:(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),? )?' +
      day,
    'gi',
  );
  const matches = new Set(
    Array.from(text.matchAll(pattern), (m) =>
      parseDay(m[1].replace(' of ', ' ')),
    ),
  );
  return matches.size === 1 ? [...matches][0] : null;
}
function pageText(html: string) {
  return html
    .replace(
      /<(script|style|nav|footer|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,
      ' ',
    )
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;|&#xa0;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function dates(text: string) {
  return {
    opens: labelledDate(
      text,
      'applications? (?:will )?open(?:s| on)?|opening of the application site',
    ),
    closes: labelledDate(
      text,
      'application deadline|deadline for applications|applications? (?:will )?close on|submissions accepted until|apply by|\\bdeadline:',
    ),
  };
}
export function programmeStatus(html: string, heading: string, now: Date) {
  const fragment = html
    .split(/<h2\b[^>]*>/i)
    .slice(1)
    .find((p) =>
      pageText(p.split(/<\/h2>/i)[0])
        .toLowerCase()
        .includes(heading.toLowerCase()),
    );
  if (!fragment) return { state: 'needs-review' };
  const { opens, closes } = dates(pageText(fragment)),
    today = now.toISOString().slice(0, 10);
  if (
    !opens &&
    /application dates.{0,90}will be published/i.test(pageText(html))
  )
    return { opens, closes, state: 'awaiting-dates' };
  return {
    opens,
    closes,
    state:
      closes && closes < today
        ? 'expired'
        : opens && opens > today
          ? 'upcoming'
          : 'needs-application-verification',
  };
}
export function programmeSignal(
  programme: Programme,
  html: string,
  at: number,
): ProgrammeCheck {
  const text = pageText(html);
  if (
    !text.toLowerCase().includes(programme.anchor) ||
    /captcha|access denied|verify (?:you are|that you are) human/i.test(
      text.slice(0, 250),
    )
  )
    return { state: 'unavailable', at };
  const today = new Date(at).toISOString().slice(0, 10);
  // Separate tracks and universities may publish different dates. Keep the
  // programme index neutral instead of applying one route's date to all.
  if (
    ['nyuad', 'warwick', 'tri', 'ai2', 'embl', 'energy', 'vsrp'].includes(
      programme.id,
    )
  )
    return { state: 'watch', at };
  const { opens, closes } = dates(text);
  const closed =
    /\b(?:applications? (?:for [^.!?]{1,48} )?(?:are |is |have )?(?:now |currently )?closed|no longer accepting applications|call closed|call for [^.!?]{0,40} has (?:now )?concluded)\b/i.test(
      text,
    );
  const announcement =
    /\b(?:applications? (?:for (?:summer )?20\d\d )?(?:are |is )?(?:now |currently )?open\b(?! on)|accepting applications for (?:summer )?20\d\d)\b/i.test(
      text,
    );
  if ((closed && announcement) || (opens && closes && opens > closes))
    return { state: 'watch', at };
  if (opens && opens > today) return { state: 'upcoming', at, opens };
  if (closed || (closes && closes < today)) return { state: 'closed', at };
  if (
    closes &&
    (!programme.publishedDeadline || closes === programme.publishedDeadline)
  )
    return { state: 'dates', deadline: closes, at };
  return { state: announcement ? 'announced' : 'watch', at };
}

export async function checkProgramme(
  programme: Programme,
  read: (url: string) => Promise<Response>,
  at: number,
): Promise<ProgrammeCheck> {
  try {
    const response = await read(programme.url);
    if (
      !response.ok ||
      !response.headers.get('content-type')?.includes('text/html')
    ) {
      await response.body?.cancel();
      return { state: 'unavailable', at };
    }
    return programmeSignal(programme, await response.text(), at);
  } catch {
    return { state: 'unavailable', at };
  }
}

export function publicChecks(input: unknown, now: number): ProgrammeChecks {
  const result: ProgrammeChecks = {};
  if (!input || typeof input !== 'object') return result;
  for (const { id } of programmes) {
    const item = (input as ProgrammeChecks)[id];
    if (
      !item ||
      !Number.isSafeInteger(item.at) ||
      item.at > now ||
      now - item.at > 72 * 3600000 ||
      !states.includes(item.state)
    )
      continue;
    const { at, state, opens, deadline } = item;
    if (state === 'dates' || state === 'upcoming') {
      const day = state === 'dates' ? deadline : opens;
      if (
        typeof day !== 'string' ||
        !/^\d{4}-\d\d-\d\d$/.test(day) ||
        !Number.isFinite(Date.parse(day)) ||
        new Date(day).toISOString().slice(0, 10) !== day
      )
        continue;
      if (day < new Date(now).toISOString().slice(0, 10)) {
        result[id] = { at, state: state === 'dates' ? 'closed' : 'watch' };
        continue;
      }
    }
    result[id] = {
      at,
      state,
      ...(state === 'dates' ? { deadline } : {}),
      ...(state === 'upcoming' ? { opens } : {}),
    };
  }
  return result;
}

export async function readProgrammeWatch(
  store: SharedSnapshotStore,
  now: number,
) {
  const value = await store.get(watchKey);
  return publicChecks(value ? JSON.parse(value) : null, now);
}

// One page per tick, time-derived rotation, independent of the jobs database.
// Only this cron writes the compact snapshot. Keep the existing cache namespace.
export async function tickProgrammeWatch(
  store: SharedSnapshotStore,
  scheduledTime: number,
  fetcher: typeof fetch = fetch,
) {
  const programme =
    programmes[Math.floor(scheduledTime / interval) % programmes.length];
  const read = allowedPageFetcher([{ homepage: programme.url }], fetcher);
  const check = await checkProgramme(programme, read, scheduledTime);
  const previous = await readProgrammeWatch(store, Date.now());
  if ((previous[programme.id]?.at ?? 0) >= scheduledTime) return;
  await store.put(
    watchKey,
    JSON.stringify({ ...previous, [programme.id]: check }),
    { expirationTtl: 7 * 86400 },
  );
  if (check.state === 'unavailable')
    console.warn('Programme needs review', programme.id);
}
