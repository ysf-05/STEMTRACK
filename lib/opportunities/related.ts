import type { Career, Opportunity, WorkStyle } from '../../data/types.ts';
import { opportunityStatus } from '../filters.ts';
import { isPublishableOpportunity } from './schema.ts';

export interface RelatedResult<T> {
  item: T;
  score: number;
  reasons: string[];
}

const overlap = (left: readonly string[], right: readonly string[]) =>
  left.filter((value) => right.includes(value));

function opportunityText(opportunity: Opportunity): string {
  return [
    opportunity.title,
    opportunity.summary,
    opportunity.description,
    opportunity.roleFamily,
    ...opportunity.programmeDetails,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

function inferredWorkStyles(opportunity: Opportunity): WorkStyle[] {
  const text = opportunityText(opportunity);
  const signals: Array<[WorkStyle, RegExp]> = [
    ['Discover & Research', /research|investigat|experiment|laborator|characteri|photon|optics/],
    ['Build & Engineer', /engineer|design|build|manufactur|implement|process|test|maintenance|controls/],
    ['Analyse & Model', /analys|model|data|diagnostic|predict|simulation|imaging/],
    ['Advise & Strategise', /advis|consult|strateg|client|business management/],
    ['Treat & Care', /patient|clinical|care|health/],
    ['Protect & Regulate', /sustainab|environment|regulat|compliance/],
  ];
  return signals.filter(([, pattern]) => pattern.test(text)).map(([style]) => style);
}

export function scoreRelatedOpportunity(
  current: Opportunity,
  candidate: Opportunity,
  now = new Date(),
): RelatedResult<Opportunity> | undefined {
  if (
    candidate.id === current.id ||
    !isPublishableOpportunity(candidate) ||
    opportunityStatus(candidate, now) === 'Closed'
  )
    return undefined;

  const fields = overlap(current.stemFields, candidate.stemFields);
  const industries = overlap(current.industries, candidate.industries);
  const stages = overlap(current.educationStages, candidate.educationStages);
  const regions = overlap(current.locations, candidate.locations);
  const sameCompany =
    Boolean(current.companyId) && current.companyId === candidate.companyId;
  const sameType = current.opportunityType === candidate.opportunityType;
  const sameRoleFamily =
    Boolean(current.roleFamily) &&
    current.roleFamily?.toLowerCase() === candidate.roleFamily?.toLowerCase();
  if (
    current.educationStages.length > 0 &&
    candidate.educationStages.length > 0 &&
    stages.length === 0
  )
    return undefined;
  const score =
    Math.min(fields.length * 4, 8) +
    Math.min(industries.length * 3, 6) +
    Math.min(stages.length, 2) +
    Math.min(regions.length, 1) +
    (sameCompany ? 5 : 0) +
    (sameType ? 2 : 0) +
    (sameRoleFamily ? 3 : 0);

  if (score < 8) return undefined;
  return {
    item: candidate,
    score,
    reasons: [
      ...(sameCompany ? ['Same employer'] : []),
      ...fields,
      ...industries,
      ...regions,
      ...(sameRoleFamily ? ['Same role family'] : []),
      ...(sameType ? [sameType && candidate.opportunityType] : []),
    ].filter(Boolean).slice(0, 4),
  };
}

export function relatedOpportunitiesFor(
  current: Opportunity,
  candidates: readonly Opportunity[],
  options: { limit?: number; now?: Date } = {},
): RelatedResult<Opportunity>[] {
  const limit = options.limit ?? 3;
  const now = options.now ?? new Date();
  return candidates
    .map((candidate) => scoreRelatedOpportunity(current, candidate, now))
    .filter((result): result is RelatedResult<Opportunity> => Boolean(result))
    .sort(
      (left, right) =>
        right.score - left.score ||
        left.item.title.localeCompare(right.item.title),
    )
    .slice(0, limit);
}

export function scoreRelatedCareer(
  opportunity: Opportunity,
  career: Career,
): RelatedResult<Career> | undefined {
  const fields = overlap(opportunity.stemFields, career.stemFields);
  const industries = overlap(opportunity.industries, career.industries);
  const workStyles = overlap(inferredWorkStyles(opportunity), career.workStyles);
  const advisoryCareer = career.workStyles.includes('Advise & Strategise');
  const advisoryOpportunity = inferredWorkStyles(opportunity).includes(
    'Advise & Strategise',
  );
  const directTechnical =
    fields.length > 0 &&
    industries.length > 0 &&
    career.workStyles.some((style) =>
      ['Discover & Research', 'Build & Engineer', 'Analyse & Model'].includes(
        style,
      ),
    );
  if (fields.length === 0 || industries.length === 0) return undefined;
  const score =
    Math.min(fields.length * 4, 12) +
    Math.min(industries.length * 5, 10) +
    Math.min(workStyles.length * 4, 8) +
    (directTechnical ? 6 : 0) -
    (advisoryCareer && !advisoryOpportunity ? 10 : 0);

  if (score < 15) return undefined;
  return {
    item: career,
    score,
    reasons: [...fields, ...industries, ...workStyles].slice(0, 4),
  };
}

export function relatedCareersFor(
  opportunity: Opportunity,
  careers: readonly Career[],
  limit = 3,
): RelatedResult<Career>[] {
  return careers
    .map((career) => scoreRelatedCareer(opportunity, career))
    .filter((result): result is RelatedResult<Career> => Boolean(result))
    .sort(
      (left, right) =>
        right.score - left.score ||
        left.item.title.localeCompare(right.item.title),
    )
    .slice(0, limit);
}
