import type {
  OpportunityType,
  Preferences,
  UndergraduateYear,
  WorkStyle,
} from '@/data/types';
import {
  industryNames,
  opportunityTypes,
  stemFields,
  undergraduateYears,
  workStyles,
} from '../data/taxonomies.ts';

import { locationChoice, locationLabel } from './geography.ts';
import {
  universityStages,
  type UniversityStage,
} from './opportunities/university.ts';

export const PREFERENCES_KEY = 'stemtrack-preferences-v1';
export const LEGACY_PREFERENCES_KEY = 'orbital-preferences';
export const PREFERENCES_EVENT = 'stemtrack-preferences-changed';
export const emptyPreferences: Preferences = {
  stage: [],
  undergraduateYears: [],
  fields: [],
  work: [],
  industries: [],
  locations: [],
  opportunityTypes: [],
};

interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

const stageAliases: Record<string, UniversityStage | undefined> = {
  'PhD / Doctoral': 'PhD / Doctoral',
  Undergraduate: 'Undergraduate',
  'Master’s': 'Master’s / Postgraduate',
  'Master’s / Postgraduate': 'Master’s / Postgraduate',
  'Graduate / Early Career': 'Graduate / Early Career',
};
const yearAliases: Record<string, UndergraduateYear | undefined> = {
  'First year': 'First year',
  'Second year': 'Intermediate year',
  'Intermediate year': 'Intermediate year',
  'Penultimate year': 'Penultimate year',
  'Final year': 'Final year',
};
const workAliases: Record<string, WorkStyle | undefined> = {
  'Research & Development': 'Discover & Research',
  Technology: 'Build & Engineer',
  'Commercial / Strategy': 'Advise & Strategise',
  Healthcare: 'Treat & Care',
  'Data & analytics': 'Analyse & Model',
  Engineering: 'Build & Engineer',
  Sustainability: 'Protect & Regulate',
  'Discover & Research': 'Discover & Research',
  'Build & Engineer': 'Build & Engineer',
  'Analyse & Model': 'Analyse & Model',
  'Advise & Strategise': 'Advise & Strategise',
  'Treat & Care': 'Treat & Care',
  'Commercialise & Grow': 'Commercialise & Grow',
  'Teach & Communicate': 'Teach & Communicate',
  'Protect & Regulate': 'Protect & Regulate',
};
const opportunityAliases: Record<string, OpportunityType | undefined> = {
  Internship: 'Internship',
  'Industrial placement': 'Industrial placement',
  'Research placement': 'Research placement',
  Apprenticeship: 'Apprenticeship',
  'Work experience': 'Work experience',
  'Graduate role': 'Graduate role',
  'Insight programme': 'Insight / spring programme',
  'Insight / spring programme': 'Insight / spring programme',
  'School-leaver / entry-level role': 'School-leaver / entry-level role',
  Scholarship: 'Scholarship / fellowship',
  Fellowship: 'Scholarship / fellowship',
  'Scholarship / fellowship': 'Scholarship / fellowship',
};

const strings = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
const mapValid = <T extends string>(
  values: string[],
  aliases: Record<string, T | undefined>,
  allowed: readonly string[],
) => [
  ...new Set(
    values
      .map((value) => aliases[value])
      .filter(
        (value): value is T =>
          typeof value === 'string' && allowed.includes(value),
      ),
  ),
];

export function sanitisePreferences(value: unknown): Preferences | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return null;
  const candidate = value as Partial<Record<keyof Preferences, unknown>>;
  return {
    stage: mapValid(strings(candidate.stage), stageAliases, universityStages),
    undergraduateYears: mapValid(
      strings(candidate.undergraduateYears),
      yearAliases,
      undergraduateYears,
    ),
    fields: strings(candidate.fields).filter((value) =>
      stemFields.includes(value as (typeof stemFields)[number]),
    ),
    work: mapValid(strings(candidate.work), workAliases, workStyles),
    industries: strings(candidate.industries).filter((value) =>
      industryNames.includes(value as (typeof industryNames)[number]),
    ),
    locations: [
      ...new Set(
        strings(candidate.locations).flatMap(
          (value) => locationChoice(value) ?? [],
        ),
      ),
    ],
    opportunityTypes: mapValid(
      strings(candidate.opportunityTypes),
      opportunityAliases,
      opportunityTypes,
    ),
  };
}

export function migrateLegacyPreferences(raw: unknown): Preferences {
  if (!Array.isArray(raw)) return emptyPreferences;
  const arrays = raw.map(strings);
  return (
    sanitisePreferences({
      stage: arrays[0],
      undergraduateYears: [],
      fields: arrays[1],
      work: arrays[2],
      industries: arrays[3],
      locations: arrays[4],
      opportunityTypes: arrays[5],
    }) ?? emptyPreferences
  );
}

export function loadPreferences(storage?: StorageLike): Preferences | null {
  try {
    const store =
      storage ??
      (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return null;
    const current = store.getItem(PREFERENCES_KEY);
    if (current) {
      const parsed = sanitisePreferences(JSON.parse(current));
      // Without a stage or a subject there is no profile to match against.
      const sanitised =
        parsed && (parsed.stage.length || parsed.fields.length) ? parsed : null;
      if (sanitised) store.setItem(PREFERENCES_KEY, JSON.stringify(sanitised));
      return sanitised;
    }
    const legacy = store.getItem(LEGACY_PREFERENCES_KEY);
    if (!legacy) return null;
    const migrated = migrateLegacyPreferences(JSON.parse(legacy));
    store.setItem(PREFERENCES_KEY, JSON.stringify(migrated));
    store.removeItem(LEGACY_PREFERENCES_KEY);
    return migrated;
  } catch {
    return null;
  }
}

export function savePreferences(
  preferences: Preferences,
  storage?: StorageLike,
) {
  const store =
    storage ??
    (typeof window !== 'undefined' ? window.localStorage : undefined);
  store?.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
  if (!storage && typeof window !== 'undefined')
    window.dispatchEvent(new Event(PREFERENCES_EVENT));
}
export function clearPreferences(storage?: StorageLike) {
  const store =
    storage ??
    (typeof window !== 'undefined' ? window.localStorage : undefined);
  store?.removeItem(PREFERENCES_KEY);
  store?.removeItem(LEGACY_PREFERENCES_KEY);
  if (!storage && typeof window !== 'undefined')
    window.dispatchEvent(new Event(PREFERENCES_EVENT));
}
export function profileValues(preferences: Preferences) {
  return [
    ...preferences.stage,
    ...preferences.undergraduateYears,
    ...preferences.fields,
    ...preferences.work,
    ...preferences.industries,
    ...preferences.locations.map(locationLabel),
    ...preferences.opportunityTypes,
  ];
}
