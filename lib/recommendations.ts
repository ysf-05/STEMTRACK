import { opportunityFunction, opportunityWorkStyle } from './opportunities/career-function.ts';
import type {
  Career,
  Company,
  Industry,
  Insight,
  Opportunity,
  Preferences,
  WorkStyle,
} from '@/data/types';

import { employerCountries, locationLabel, locationMatches, opportunityCountries } from './geography.ts';

export type MatchLabel = 'Excellent match' | 'Strong match' | 'Relevant match' | 'Explore further';
export interface Match<T> {
  item: T;
  score: number;
  label: MatchLabel;
  reasons: string[];
  eligible?: boolean;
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

export function scoreOpportunity(
  item: Opportunity,
  prefs: Preferences,
): Match<Opportunity> {
  const stage = overlap(prefs.stage, item.educationStages);
  const year = overlap(prefs.undergraduateYears, item.undergraduateYears);
  const fields = overlap(prefs.fields, item.stemFields);
  const industries = overlap(prefs.industries, item.industries);
  const locations = prefs.locations.filter(value => locationMatches(value, opportunityCountries(item))).map(locationLabel);
  const types = prefs.opportunityTypes.filter(
    (value) => value === item.opportunityType,
  );
  const stageEligible = prefs.stage.length === 0 || stage.length > 0;
  const yearEligible =
    !prefs.stage.includes('Undergraduate') ||
    item.undergraduateYears.length === 0 ||
    year.length > 0;
  const eligible = stageEligible && yearEligible;
  const score =
    (eligible ? 3 : -8) +
    stage.length * 5 +
    year.length * 4 +
    fields.length * 4 +
    industries.length * 3 +
    locations.length * 3 +
    types.length * 3;
  const preferredStyle = opportunityWorkStyle(item);
  const functions = preferredStyle && prefs.work.includes(preferredStyle) ? [opportunityFunction(item)] : [];
  const dimensions = [stage, year, fields, industries, locations, types, functions].filter(
    (matches) => matches.length > 0,
  ).length;
  return {
    item,
    score: score + functions.length * 2,
    label: label(score + functions.length * 2, dimensions, 18),
    eligible,
    reasons: uniqueReasons(fields, stage, year, industries, locations, types, functions),
  };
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
  const locations = prefs.locations.filter(value => locationMatches(value, employerCountries(item))).map(locationLabel);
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
