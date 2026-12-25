import type { Opportunity, PublicOpportunity } from '../../data/types.ts';
import { opportunityStatus } from '../filters.ts';
import { inUniversityScope } from './university.ts';
import { isPublishableOpportunity } from './schema.ts';
import { isEditoriallyExcluded } from './editorial-exclusions.ts';

export { isEditoriallyExcluded };

/** Public projections only: private review records never enter discovery or saves. */
export function isPublicOpportunity(item: Opportunity): item is PublicOpportunity {
  return item.recordKind === 'public' && item.publicProjection === true && isPublishableOpportunity(item);
}

export function isCurrentPublicOpportunity(item: Opportunity, now = new Date()): item is PublicOpportunity {
  return isPublicOpportunity(item) && !isEditoriallyExcluded(item) && inUniversityScope(item) && !['Closed', 'Needs verification'].includes(opportunityStatus(item, now));
}

export const overlap = (left: readonly string[], right: readonly string[]) =>
  [...new Set(left)].filter((value) => right.includes(value));

export function compareOpportunities(left: Opportunity, right: Opportunity) {
  return right.dateAdded.localeCompare(left.dateAdded) || left.title.localeCompare(right.title) || left.id.localeCompare(right.id);
}

export function companyOpportunitiesFor(companyId: string, candidates: readonly Opportunity[], limit = 3, now = new Date()) {
  return candidates.filter((item) => item.companyId === companyId && isCurrentPublicOpportunity(item, now))
    .sort(compareOpportunities).slice(0, limit);
}

export function industryOpportunitiesFor(industry: string, candidates: readonly Opportunity[], now = new Date()) {
  return candidates.filter((item) => isCurrentPublicOpportunity(item, now) && item.industries.includes(industry))
    .sort(compareOpportunities);
}

export function indexCurrentOpportunitiesByIndustry(candidates: readonly Opportunity[], now = new Date()) {
  const index = new Map<string, PublicOpportunity[]>();
  for (const item of candidates) {
    if (!isCurrentPublicOpportunity(item, now)) continue;
    for (const industry of new Set(item.industries)) {
      const bucket = index.get(industry);
      if (bucket) bucket.push(item);
      else index.set(industry, [item]);
    }
  }
  return index;
}
