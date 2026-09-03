import publicDataset from '../../data/generated/public-opportunities.json' with { type: 'json' };
import type { PublicOpportunity } from '../../data/types.ts';
import { isPublishableOpportunity } from './schema.ts';

export interface OpportunityRepository {
  listPublic(): PublicOpportunity[];
  findPublicBySlug(slug: string): PublicOpportunity | undefined;
}

const importedRecords = publicDataset.records as unknown as PublicOpportunity[];

class LocalOpportunityRepository implements OpportunityRepository {
  listPublic(): PublicOpportunity[] {
    return importedRecords.filter(isPublishableOpportunity);
  }

  findPublicBySlug(slug: string): PublicOpportunity | undefined {
    return this.listPublic().find((opportunity) => opportunity.slug === slug);
  }
}

export const opportunityRepository: OpportunityRepository =
  new LocalOpportunityRepository();

export const opportunitiesV2 = opportunityRepository.listPublic();
