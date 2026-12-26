import { isEditoriallyExcluded } from './opportunities/editorial-exclusions.ts';
import type { Opportunity, OpportunityStatus, Preferences } from '@/data/types';
import { isPublishableOpportunity } from './opportunities/schema.ts';
import { recentlyVerified, thisWeek } from './opportunities/freshness.ts';
import { stemFields, undergraduateYears } from '../data/taxonomies.ts';

import {
  locationChoice,
  locationMatches,
  opportunityCountries,
} from './geography.ts';
import {
  opportunityRoleCategory,
  roleCategories,
  roleCategoryKey,
} from './opportunities/role-category.ts';
import { scoreOpportunity } from './recommendations.ts';
import { opportunityDate } from './opportunities/recency.ts';
import { opportunityFunction } from './opportunities/career-function.ts';
import { inUniversityScope } from './opportunities/university.ts';

export interface OpportunityFilters {
  keyword: string;
  opportunityType: string;
  field: string;
  industry: string;
  stage: string;
  year: string;
  location: string;
  status: string;
  careerFunction: string;
  category?: string;
  employer: string;
  verified?: '7d';
  added?: '7d';
}
export type OpportunitySort = 'relevance' | 'deadline' | 'recent' | 'mix';
export const opportunityStatuses = [
  'Open',
  'Closing soon',
  'Rolling',
  'Deadline not stated',
  'Closed',
] as const satisfies readonly OpportunityStatus[];
export const recentAdditionLabel = 'Added in last 7 days';
export const recentVerificationLabel = 'Verified in last 7 days';
export const emptyOpportunityFilters: OpportunityFilters = {
  keyword: '',
  opportunityType: '',
  field: '',
  industry: '',
  stage: '',
  year: '',
  location: '',
  status: '',
  careerFunction: '',
  employer: '',
};

export function opportunityStatus(
  opportunity: Opportunity,
  now = new Date(),
): OpportunityStatus {
  if (!opportunity.isDemo && !isPublishableOpportunity(opportunity))
    return 'Needs verification';
  if (
    opportunity.recordKind === 'public' &&
    opportunity.sourceAvailability === 'closed'
  )
    return 'Closed';
  if (
    opportunity.recordKind === 'public' &&
    opportunity.sourceAvailability === 'review'
  ) {
    if (
      !opportunity.deadline ||
      now.getTime() <= Date.parse(opportunity.deadline + 'T23:59:59Z')
    )
      return 'Needs verification';
  }
  if (opportunity.deadlineType === 'Rolling') return 'Rolling';
  if (opportunity.deadlineType === 'Not stated' || !opportunity.deadline)
    return 'Deadline not stated';
  const days =
    (new Date(`${opportunity.deadline}T23:59:59Z`).getTime() - now.getTime()) /
    86_400_000;
  if (days < 0) return 'Closed';
  return days <= 21 ? 'Closing soon' : 'Open';
}

export function filterOpportunities(
  items: Opportunity[],
  filters: OpportunityFilters,
  now = new Date(),
): Opportunity[] {
  const q = filters.keyword.trim().toLowerCase();
  return items.filter((item) => {
    const category =
      q || filters.category ? opportunityRoleCategory(item) : undefined;
    return (
      !isEditoriallyExcluded(item) && inUniversityScope(item) &&
      (!(filters.verified || filters.added) ||
        (item.recordKind === 'public' &&
          item.publicProjection === true &&
          (!filters.verified || recentlyVerified(item, now)) &&
          (!filters.added || thisWeek(item.dateAdded, now)))) &&
      ((filters.status && !filters.verified && !filters.added) ||
        !['Closed', 'Needs verification'].includes(
          opportunityStatus(item, now),
        )) &&
      (!q ||
        [
          item.title,
          item.companyName,
          item.summary,
          ...item.stemFields,
          ...item.industries,
          item.opportunityType,
          item.locationDisplayText,
          opportunityFunction(item),
          category && roleCategories[category],
          ...item.tags,
        ]
          .join(' ')
          .toLowerCase()
          .includes(q)) &&
      (!filters.opportunityType ||
        item.opportunityType === filters.opportunityType) &&
      (!filters.field || item.stemFields.includes(filters.field)) &&
      (!filters.industry || item.industries.includes(filters.industry)) &&
      (!filters.stage ||
        item.educationStages.includes(
          filters.stage as Opportunity['educationStages'][number],
        )) &&
      (!filters.year ||
        item.undergraduateYears.includes(
          filters.year as Opportunity['undergraduateYears'][number],
        )) &&
      (!filters.location ||
        locationMatches(filters.location, opportunityCountries(item))) &&
      (!filters.status || opportunityStatus(item, now) === filters.status) &&
      (!filters.careerFunction ||
        opportunityFunction(item) === filters.careerFunction) &&
      (!filters.category || category === filters.category) &&
      (!filters.employer || item.companyName === filters.employer)
    );
  });
}

function relevance(item: Opportunity, prefs?: Preferences): number {
  if (!prefs) return item.featured ? 1 : 0;
  const match = scoreOpportunity(item, prefs);
  return match.score - (match.label === 'Explore further' ? 100 : 0);
}

/** Deal newest-first matches into rounds, one role per employer in each round. */
export function mixEmployers(recent: readonly Opportunity[]): Opportunity[] {
  // A newer warned role must not consume an employer’s first verified slot.
  const occurrences = new Map<string, number>();
  const current: Opportunity[][] = [];
  const warnings: Opportunity[][] = [];
  for (const item of recent) {
    const warned = item.recordKind === 'public' && item.sourceAvailability === 'warning';
    const rounds = warned ? warnings : current;
    const key = Number(warned) + ':' + item.companyName.trim().replace(/\s+/g, ' ').toLowerCase();
    const index = occurrences.get(key) ?? 0;
    (rounds[index] ??= []).push(item);
    occurrences.set(key, index + 1);
  }
  return current.flat().concat(warnings.flat());
}

export function sortOpportunities(
  items: Opportunity[],
  sort: OpportunitySort,
  prefs?: Preferences,
): Opportunity[] {
  if (sort === 'mix') return mixEmployers(sortOpportunities(items, 'recent'));
  if (sort === 'relevance') {
    return items
      .map((item) => ({ item, score: relevance(item, prefs) }))
      .sort(
        (a, b) =>
          b.score - a.score ||
          Number(b.item.featured) - Number(a.item.featured) ||
          a.item.title.localeCompare(b.item.title),
      )
      .map(({ item }) => item);
  }
  if (sort === 'deadline')
    return [...items].sort((a, b) =>
      (a.deadline ?? '9999-12-31').localeCompare(b.deadline ?? '9999-12-31'),
    );
  // Keep the original date order. Break ties within an intake across employers
  // so one multi-office campaign can't occupy the whole first screen.
  const recent = [...items].sort(
    (a, b) =>
      opportunityDate(b).localeCompare(opportunityDate(a)) ||
      a.id.localeCompare(b.id),
  );
  const result: Opportunity[] = [];
  for (let i = 0; i < recent.length;) {
    let end = i + 1;
    while (
      end < recent.length &&
      opportunityDate(recent[end]) === opportunityDate(recent[i])
    )
      end++;
    if (end === i + 1) result.push(recent[i]);
    else result.push(...mixEmployers(recent.slice(i, end)));
    i = end;
  }
  return result;
}

export function filtersFromSearchParams(
  params: URLSearchParams,
): OpportunityFilters {
  const category = roleCategoryKey(params.get('category') ?? '');
  const option = (key: string, values: readonly string[]) => {
    const value = params.get(key) ?? '';
    return values.includes(value) ? value : '';
  };
  return {
    ...(category ? { category } : {}),
    ...(params.get('added') === '7d' ? { added: '7d' } : {}),
    ...(params.get('verified') === '7d' ? { verified: '7d' } : {}),
    keyword: params.get('q') ?? '',
    opportunityType: params.get('type') ?? '',
    field: option('field', stemFields),
    industry: params.get('industry') ?? '',
    stage: params.get('stage') ?? '',
    year: option('year', undergraduateYears),
    location: locationChoice(params.get('location') ?? '') ?? '',
    status: option('status', opportunityStatuses),
    careerFunction: params.get('function') ?? '',
    employer: params.get('employer') ?? '',
  };
}
export function filtersToSearchParams(
  filters: OpportunityFilters,
  sort: OpportunitySort,
): URLSearchParams {
  const params = new URLSearchParams();
  const keys: Record<keyof OpportunityFilters, string> = {
    keyword: 'q',
    opportunityType: 'type',
    field: 'field',
    industry: 'industry',
    stage: 'stage',
    year: 'year',
    location: 'location',
    status: 'status',
    careerFunction: 'function',
    category: 'category',
    employer: 'employer',
    verified: 'verified',
    added: 'added',
  };
  for (const [key, param] of Object.entries(keys) as [
    keyof OpportunityFilters,
    string,
  ][]) {
    const value = filters[key];
    if (value) params.set(param, value);
  }
  params.set('sort', sort);
  return params;
}
