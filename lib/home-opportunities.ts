import type { PublicOpportunity } from '../data/types.ts';
import { isCurrentPublicOpportunity } from './opportunities/discovery.ts';

const HOMEPAGE_OPPORTUNITY_LIMIT = 3;

function newValues(values: readonly string[], selected: Set<string>) {
  return values.filter((value) => !selected.has(value)).length;
}

function isLexicographicallyGreater(
  score: readonly number[],
  comparison: readonly number[],
) {
  for (let index = 0; index < score.length; index += 1) {
    if (score[index] !== comparison[index]) {
      return score[index] > comparison[index];
    }
  }
  return false;
}

/**
 * Keeps editorially featured records authoritative. When none are featured,
 * greedily broadens employer, programme/stage, industry and geography coverage.
 * Source order is the final tie-breaker, so the result is deterministic.
 */
export function selectHomepageOpportunities(
  opportunities: readonly PublicOpportunity[],
  limit = HOMEPAGE_OPPORTUNITY_LIMIT,
  now = new Date(),
) {
  const publicOpportunities = opportunities.filter((item) => isCurrentPublicOpportunity(item, now));
  const featured = publicOpportunities.filter((item) => item.featured);
  if (featured.length > 0) return featured.slice(0, limit);

  const remaining = publicOpportunities.map((item, sourceIndex) => ({
    item,
    sourceIndex,
  }));
  const selected: PublicOpportunity[] = [];
  const employers = new Set<string>();
  const opportunityTypes = new Set<string>();
  const educationStages = new Set<string>();
  const industries = new Set<string>();
  const locations = new Set<string>();

  while (remaining.length > 0 && selected.length < limit) {
    let bestIndex = 0;
    let bestScore: readonly number[] | undefined;

    for (let index = 0; index < remaining.length; index += 1) {
      const candidate = remaining[index];
      const { item } = candidate;
      const score = [
        employers.has(item.companyName) ? 0 : 1,
        (opportunityTypes.has(item.opportunityType) ? 0 : 1) +
          newValues(item.educationStages, educationStages),
        newValues(item.industries, industries),
        newValues(item.locations, locations),
        -candidate.sourceIndex,
      ] as const;

      if (!bestScore || isLexicographicallyGreater(score, bestScore)) {
        bestIndex = index;
        bestScore = score;
      }
    }

    const [{ item }] = remaining.splice(bestIndex, 1);
    selected.push(item);
    employers.add(item.companyName);
    opportunityTypes.add(item.opportunityType);
    item.educationStages.forEach((value) => educationStages.add(value));
    item.industries.forEach((value) => industries.add(value));
    item.locations.forEach((value) => locations.add(value));
  }

  return selected;
}
