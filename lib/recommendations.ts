import { cleanNote } from './requirement-notes.ts';
import {
  opportunityFunction,
  opportunityWorkStyle,
} from './opportunities/career-function.ts';
import type {
  Career,
  Company,
  Industry,
  Insight,
  Opportunity,
  Preferences,
  UndergraduateYear,
  WorkStyle,
} from '@/data/types';

import {
  countryCode,
  employerCountries,
  locationChoice,
  locationGroups,
  locationLabel,
  locationMatches,
  opportunityCountries,
} from './geography.ts';

export type MatchLabel =
  | 'Excellent match'
  | 'Strong match'
  | 'Relevant match'
  | 'Explore further';
export interface Match<T> {
  item: T;
  score: number;
  label: MatchLabel;
  reasons: string[];
  /** False when the listing states a stage, year or place the profile does not meet. */
  eligible?: boolean;
  /** Stated requirements that rule the listing out for this profile. */
  conflicts?: string[];
  /** Facts the listing leaves open or the profile cannot answer. Never a claim either way. */
  checks?: string[];
}

const overlap = (selected: readonly string[], available: readonly string[]) =>
  selected.filter((value) => available.includes(value));
const label = (
  score: number,
  dimensions: number,
  excellentAt = 14,
): MatchLabel =>
  dimensions >= 3 && score >= excellentAt
    ? 'Excellent match'
    : dimensions >= 2 && score >= 7
      ? 'Strong match'
      : score > 0
        ? 'Relevant match'
        : 'Explore further';
const uniqueReasons = (...groups: string[][]) =>
  [...new Set(groups.flat())].slice(0, 4);

export const companyFunctions: Record<WorkStyle, string[]> = {
  'Discover & Research': ['Research & Development'],
  'Build & Engineer': ['Engineering', 'Technology', 'Operations'],
  'Analyse & Model': ['Technology', 'Research & Development', 'Engineering'],
  'Advise & Strategise': ['Consulting', 'Commercial / Strategy'],
  'Treat & Care': ['Healthcare'],
  'Commercialise & Grow': ['Commercial / Strategy', 'Technology'],
  'Teach & Communicate': ['Commercial / Strategy', 'Consulting'],
  'Protect & Regulate': ['Sustainability', 'Healthcare', 'Operations'],
};

type Fit = 'match' | 'conflict' | 'unknown';

const plainText = (value: string) => cleanNote(value).replaceAll('’', "'");
const clauses = (item: Opportunity) =>
  (item.eligibilityNotes ?? []).flatMap((note) =>
    plainText(note).split(/[.;•]\s|\n/),
  );

const laterYears: UndergraduateYear[] = ['Penultimate year', 'Final year'];
const continuingYears: UndergraduateYear[] = [
  'Intermediate year',
  ...laterYears,
];
// `unsure` covers years whose position depends on the length of the degree.
const yearWording: {
  pattern: RegExp;
  fits: UndergraduateYear[];
  unsure?: UndergraduateYear[];
}[] = [
  { pattern: /\bpenultimate\b/i, fits: ['Penultimate year'] },
  { pattern: /\bfinal[- ]year\b(?! project)/i, fits: ['Final year'] },
  {
    pattern:
      /\b(?:in (?:their|your|the) first year|first[- ]year (?:undergraduate|university|student)|first (?:or|and) second[- ]year)/i,
    fits: ['First year'],
  },
  {
    pattern:
      /\b(?:second[- ]year|sophomore)(?: standing)? (?:or|and) (?:beyond|above|higher|later)|\b(?:minimum|at least) sophomore\b/i,
    fits: continuingYears,
  },
  {
    pattern:
      /\bin (?:their|your|the) second year\b(?! (?:or|and) (?:beyond|above|higher|later))|\bsecond[- ]year (?:undergraduate|university|student)/i,
    fits: ['Intermediate year'],
    unsure: ['Penultimate year'],
  },
  {
    pattern:
      /\bthird[- ]year (?:or|and) (?:beyond|above|higher|later)|\b(?:minimum|at least) junior (?:standing|year)\b/i,
    fits: laterYears,
    unsure: ['Intermediate year'],
  },
  {
    pattern: /\brising juniors? (?:or|and) (?:rising )?seniors?\b/i,
    fits: ['Intermediate year', 'Penultimate year'],
  },
];
const optionalWording =
  /\b(?:prefer\w*|desir\w*|ideal\w*|advantage\w*|(?:any|all) years?|regardless|not (?:limited|restricted))\b/i;
const anyYearWording =
  /\b(?:first|second|third|fourth|penultimate|final)[- ]year\b|\b(?:sophomore|freshman)\b|\bjunior (?:or senior|standing)\b/i;

/** Structured years win. Otherwise only explicit, non-optional wording counts. */
function statedYears(item: Opportunity) {
  if (item.undergraduateYears.length)
    return { fits: item.undergraduateYears, unsure: [] };
  const required = clauses(item).filter(
    (clause) =>
      !optionalWording.test(clause) &&
      (!/\b(?:master'?s|ph\.?d|doctora\w*)\b/i.test(clause) ||
        /\b(?:bachelor|undergraduate)/i.test(clause)),
  );
  const rules = yearWording.filter(({ pattern }) =>
    required.some((clause) => pattern.test(clause)),
  );
  return rules.length
    ? {
        fits: [...new Set(rules.flatMap(({ fits }) => fits))],
        unsure: rules.flatMap(({ unsure }) => unsure ?? []),
      }
    : undefined;
}

/** Listed countries are exhaustive. A broad region tag alone cannot confirm a country. */
function locationFit(item: Opportunity, choice: string): Fit {
  if (locationMatches(choice, opportunityCountries(item))) return 'match';
  const selected = locationChoice(choice);
  const details = item.locationDetails ?? [];
  if (details.length)
    return details.some(({ region }) => region === selected)
      ? 'match'
      : 'conflict';
  if (item.locations.some((place) => locationChoice(place) === selected))
    return 'match';
  const regions = item.locations.filter((place) => !countryCode(place));
  const parent = locationGroups.find(({ countries }) =>
    Object.hasOwn(countries, selected ?? ''),
  )?.region;
  return item.locations.length === 0 ||
    regions.some((region) => locationChoice(region) === parent)
    ? 'unknown'
    : 'conflict';
}

const degreeWords: Record<string, string> = {
  Biology: 'biology|biological sciences?|life sciences?',
  Chemistry: 'chemistry',
  'Computer Science': 'computer science|computing',
  Engineering: 'engineering',
  'Environmental / Earth Science':
    'environmental sciences?|earth sciences?|geology|geoscience',
  'Materials Science': 'materials science',
  Mathematics: 'mathematics|maths|statistics',
  Medicine: 'medicine',
  Physics: 'physics',
};

/** A subject counts only where the requirements name it as a degree subject. */
function namedInRequirements(item: Opportunity, field: string) {
  const words = degreeWords[field];
  if (!words) return false;
  const pattern = new RegExp(
    `\\b(?:degree|bachelor|master|b\\.?sc|m\\.?sc|ph\\.?d|students?|studying|major\\w*|pursuing)\\b[^.;]{0,160}\\b(?:${words})\\b`,
    'i',
  );
  return clauses(item).some(
    (clause) =>
      !/\b(?:GCSEs?|A-levels?)\b/i.test(clause) && pattern.test(clause),
  );
}

interface WorkEvidence {
  reason: string;
  points: number;
}
const workWording: Partial<
  Record<
    WorkStyle,
    { name: string; role: RegExp; duties?: RegExp; points: number }[]
  >
> = {
  'Discover & Research': [
    {
      name: 'Research',
      role: /\b(?:research(?:er)?|R&D|(?<!data )scientist|(?:bio)?chemist|laboratory|characteri[sz]ation|synthetic chemistry|pharmacometrics|ecologist|(?:hydro)?geolog(?:ist|y))\b/i,
      duties:
        /\b(?:research(?:ing)?|R&D|laboratory|experiment\w*|characteri[sz]ing)\b/i,
      points: 4,
    },
  ],
  'Build & Engineer': [
    {
      name: 'Engineering',
      role: /\b(?:engineer(?:s|ing)?|ingenieur\w*|software|firmware|hardware|developer|mechatronics)\b/i,
      duties:
        /\b(?:engineering|prototyp\w*|CAD|software development|product development)\b/i,
      points: 4,
    },
  ],
  'Analyse & Model': [
    {
      name: 'Analysis',
      role: /\b(?:data scien(?:ce|tist)|data analy\w*|analytics|analyst|modell?ing|machine learning|statistic\w*|pharmacometrics)\b/i,
      duties:
        /\b(?:data analysis|statistic\w*|modell?ing|simulation|forecast\w*|machine learning)\b/i,
      points: 4,
    },
  ],
  'Treat & Care': [
    {
      name: 'Patient-care',
      role: /\b(?:nurs(?:e|ing)|patients?|physiotherap\w*|radiograph\w*|midwi\w*|pharmacist|paramedic|clinician|care assistant)\b/i,
      duties: /\b(?:patient care|patients|nursing care)\b/i,
      points: 4,
    },
    {
      // Relevant to a healthcare interest, but not evidence of treating patients.
      name: 'Healthcare-related',
      role: /\b(?:clinical|health ?care|medical[- ]devices?|medtech|biomedical|pharmacometrics)\b/i,
      duties: /\b(?:clinical|medical[- ]devices?|biomedical)\b/i,
      points: 3,
    },
  ],
};
const misleadingWork =
  /\b(?:market|user|equity|investment) research(?:er)?\b|\b(?:sales|recruitment) engineer\b|\bnon-?clinical\b|\b(?:health ?care|medical|clinical) (?:insurance|benefits?|cover(?:age)?|plan)\b/gi;

/** Uses the role itself, never the employer's industry or company description. */
function workEvidence(
  item: Opportunity,
  style: WorkStyle,
): WorkEvidence | undefined {
  const rules = workWording[style];
  if (!rules)
    return opportunityWorkStyle(item) === style
      ? { reason: `${opportunityFunction(item)} role`, points: 3 }
      : undefined;
  const clean = (value = '') => plainText(value).replace(misleadingWork, ' ');
  // Synced summaries repeat the title and employer name, so add no role evidence.
  const summary = item.summary.startsWith(item.title) ? '' : item.summary;
  const duties = clean([summary, ...item.programmeDetails].join(' · '));
  for (const { name, role, duties: tasks, points } of rules) {
    const title = clean(item.title).match(role)?.[0];
    if (title)
      return { reason: `${name} role (“${title}” in the title)`, points };
    const area = clean(item.roleFamily).match(role)?.[0];
    if (area)
      return { reason: `${name} role (“${area}” in the role area)`, points };
    const task = tasks && duties.match(tasks)?.[0];
    if (task)
      return { reason: `${name} tasks (“${task}” in the listing)`, points: 2 };
  }
  if (
    style === 'Discover & Research' &&
    item.opportunityType === 'Research placement'
  )
    return { reason: 'Research placement', points: 4 };
  return undefined;
}

const diminishing = (
  count: number,
  first: number,
  extra: number,
  max: number,
) => (count ? Math.min(max, first + (count - 1) * extra) : 0);

export function scoreOpportunity(
  item: Opportunity,
  prefs: Preferences,
): Match<Opportunity> {
  const conflicts: string[] = [];
  const checks: string[] = [];
  // An open question the listing itself raises keeps a match below Excellent.
  let unresolved = false;
  const raise = (check: string) => {
    unresolved = true;
    checks.push(check);
  };

  let stage: string[] = overlap(prefs.stage, item.educationStages);
  let year: string[] = [];
  if (prefs.stage.length && !stage.length)
    conflicts.push(
      item.educationStages.length
        ? `Listed for ${item.educationStages.join(' or ')}`
        : 'No study stage is listed',
    );
  if (stage.includes('Undergraduate')) {
    const stated = statedYears(item);
    if (!stated) {
      if (clauses(item).some((clause) => anyYearWording.test(clause)))
        raise('Check the study-year requirement');
      else checks.push('The listing does not record a study year');
    } else if (!prefs.undergraduateYears.length)
      raise('Check the study-year requirement');
    else {
      year = overlap(prefs.undergraduateYears, stated.fits);
      if (
        !year.length &&
        overlap(prefs.undergraduateYears, stated.unsure).length
      )
        raise('Check the study-year requirement');
      else if (!year.length) {
        // A year limit closes the undergraduate route, not a separate postgraduate one.
        stage = stage.filter((value) => value !== 'Undergraduate');
        if (!stage.length)
          conflicts.push(`Listed for ${stated.fits.join(' or ')}`);
      }
    }
  }

  const places = prefs.locations.map((choice) => ({
    choice,
    fit: locationFit(item, choice),
  }));
  // Name the most specific choice: a UK role matches "United Kingdom", not also "Europe".
  const matched = places.filter(({ fit }) => fit === 'match');
  const place = matched.find(({ choice }) => countryCode(choice)) ?? matched[0];
  const locations = place
    ? [locationLabel(countryCode(place.choice) ?? place.choice)]
    : [];
  if (places.length && !place) {
    if (places.some(({ fit }) => fit === 'unknown'))
      raise('The listing does not confirm a country you chose');
    else conflicts.push('Listed outside the places you chose');
  }

  const requirements = clauses(item).join('; ');
  if (/\bgraduat(?:ion|ing)\b[^.;]{0,60}\b20\d\d\b/i.test(requirements))
    raise('Check the graduation dates');
  if (
    item.visaNotes ||
    /\b(?:UAE|Emirati|Saudi|U\.?S\.?|UK|British) (?:nationals?|citizens?(?:hip)?)\b|إمارات/i.test(
      `${item.title}; ${requirements}`,
    )
  )
    raise('Check the nationality or work-authorisation rules');

  const fields = overlap(prefs.fields, item.stemFields);
  const named = prefs.fields.filter(
    (field) => !fields.includes(field) && namedInRequirements(item, field),
  );
  const work = prefs.work
    .flatMap((style) => workEvidence(item, style) ?? [])
    .sort((a, b) => b.points - a.points);
  const industries = overlap(prefs.industries, item.industries);
  const types = prefs.opportunityTypes.filter(
    (value) => value === item.opportunityType,
  );
  const subjects = [
    ...fields,
    ...named.map((field) => `${field} named in the requirements`),
  ];

  const eligible = conflicts.length === 0;
  const points =
    3 +
    (stage.length ? 5 : 0) +
    (year.length ? 4 : 0) +
    (fields.length
      ? diminishing(fields.length, 4, 2, 7)
      : named.length
        ? 3
        : 0) +
    Math.min(
      6,
      work.reduce((total, entry) => total + entry.points, 0),
    ) +
    diminishing(industries.length, 3, 1, 4) +
    (locations.length ? 3 : 0) +
    (types.length ? 3 : 0);
  const dimensions = [
    stage,
    year,
    subjects,
    work,
    industries,
    locations,
    types,
  ].filter((matches) => matches.length > 0).length;
  // Stage, place or a large sector alone does not make a role personal.
  const relevant = prefs.fields.length
    ? subjects.length > 0
    : prefs.work.length || prefs.industries.length
      ? work.length > 0 || industries.length > 0
      : dimensions > 0;
  const workMet = !prefs.work.length || work.length > 0;
  const complete =
    !unresolved &&
    workMet &&
    (!prefs.opportunityTypes.length || types.length > 0);
  const matchLabel: MatchLabel =
    !eligible || !relevant
      ? 'Explore further'
      : complete && dimensions >= 4 && points >= 18
        ? 'Excellent match'
        : workMet && dimensions >= 3 && points >= 12
          ? 'Strong match'
          : 'Relevant match';

  return {
    item,
    // Always below every eligible listing, and below the score > 0 gates used by callers.
    score: eligible ? points : points - 1000,
    label: matchLabel,
    eligible,
    reasons: eligible
      ? uniqueReasons(
          subjects.slice(0, 1),
          work.slice(0, 1).map(({ reason }) => reason),
          year.length ? year.slice(0, 1) : stage.slice(0, 1),
          locations,
          industries,
          types,
          subjects.slice(1),
        )
      : [],
    conflicts,
    checks,
  };
}

const labelOrder: MatchLabel[] = [
  'Excellent match',
  'Strong match',
  'Relevant match',
  'Explore further',
];

/**
 * The only list to present as personalised. Pass current public listings.
 * Returns nothing without a study stage, because eligibility cannot be checked.
 */
export function selectOpportunityMatches<T extends Opportunity>(
  items: readonly T[],
  prefs: Preferences,
  limit = Infinity,
): (Match<Opportunity> & { item: T })[] {
  if (!prefs.stage.length) return [];
  return items
    .map((item) => ({ ...scoreOpportunity(item, prefs), item }))
    .filter(
      (match) =>
        match.eligible &&
        match.label !== 'Explore further' &&
        match.reasons.length > 0,
    )
    .sort(
      (a, b) =>
        labelOrder.indexOf(a.label) - labelOrder.indexOf(b.label) ||
        b.score - a.score,
    )
    .slice(0, limit);
}

export function scoreCareer(item: Career, prefs: Preferences): Match<Career> {
  const fields = overlap(prefs.fields, item.stemFields);
  const work = overlap(prefs.work, item.workStyles);
  const industries = overlap(prefs.industries, item.industries);
  const unrelatedAdvisoryPenalty =
    item.workStyles.includes('Advise & Strategise') &&
    !prefs.work.includes('Advise & Strategise')
      ? 5
      : 0;
  const score =
    fields.length * 5 +
    work.length * 4 +
    industries.length * 2 -
    unrelatedAdvisoryPenalty;
  const dimensions = [fields, work, industries].filter(
    (matches) => matches.length > 0,
  ).length;
  return {
    item,
    score,
    label: label(score, dimensions, 16),
    reasons: uniqueReasons(fields, work, industries),
  };
}

export function scoreCompany(
  item: Company,
  prefs: Preferences,
): Match<Company> {
  const fields = overlap(prefs.fields, item.stemFields);
  const work = prefs.work.filter((style) =>
    companyFunctions[style].some((value) =>
      item.careerFunctions.includes(value),
    ),
  );
  const industries = overlap(prefs.industries, item.industries);
  const locations = prefs.locations
    .filter((value) => locationMatches(value, employerCountries(item)))
    .map(locationLabel);
  const score =
    fields.length * 4 +
    work.length * 3 +
    industries.length * 3 +
    locations.length * 3;
  const dimensions = [fields, work, industries, locations].filter(
    (matches) => matches.length > 0,
  ).length;
  return {
    item,
    score,
    label: label(score, dimensions),
    reasons: uniqueReasons(fields, work, industries, locations),
  };
}

export function scoreIndustry(
  item: Industry,
  prefs: Preferences,
): Match<Industry> {
  const fields = overlap(prefs.fields, item.stemFields);
  const work = prefs.work.filter((style) =>
    companyFunctions[style].some((value) =>
      item.careerFunctions.some(
        (fn) => fn.name.includes(value) || value.includes(fn.name),
      ),
    ),
  );
  const industries = prefs.industries.includes(item.name) ? [item.name] : [];
  const score = fields.length * 4 + work.length * 2 + industries.length * 5;
  const dimensions = [fields, work, industries].filter(
    (matches) => matches.length > 0,
  ).length;
  return {
    item,
    score,
    label: label(score, dimensions),
    reasons: uniqueReasons(industries, fields, work),
  };
}

export function scoreInsight(
  item: Insight,
  prefs: Preferences,
): Match<Insight> {
  const values = [
    ...prefs.fields,
    ...prefs.work,
    ...prefs.industries,
    ...prefs.locations,
  ];
  const reasons = overlap(values, item.tags);
  const score = reasons.length * 3;
  return {
    item,
    score,
    label: label(score, Math.min(reasons.length, 3)),
    reasons: reasons.slice(0, 4),
  };
}

export function rankMatches<T>(
  items: T[],
  scorer: (item: T, prefs: Preferences) => Match<T>,
  prefs: Preferences,
) {
  return items
    .map((item) => scorer(item, prefs))
    .sort((a, b) => b.score - a.score);
}
