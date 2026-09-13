import type { Opportunity, PublicOpportunity } from '../../data/types.ts';
import { isCurrentPublicOpportunity, isPublicOpportunity } from './discovery.ts';

export interface OpportunityRepository {
  listPublic(): PublicOpportunity[];
  listCurrent(now?: Date): PublicOpportunity[];
  findPublicBySlug(slug: string): PublicOpportunity | undefined;
  findPublicById(id: string): PublicOpportunity | undefined;
}

/** Source-independent public snapshot. No files, network, secrets or React. */
export function createOpportunityRepository(records: readonly Opportunity[]): OpportunityRepository {
  const snapshot = records.filter(isPublicOpportunity);
  return {
    listPublic: () => [...snapshot],
    listCurrent: (now = new Date()) => snapshot.filter((item) => isCurrentPublicOpportunity(item, now)),
    findPublicBySlug: (slug) => snapshot.find((item) => item.slug === slug),
    findPublicById: (id) => snapshot.find((item) => item.id === id),
  };
}
