import publicDataset from '../../data/generated/public-opportunities.json' with { type: 'json' };
import type { Opportunity } from '../../data/types.ts';
import { isPublishableOpportunity } from './schema.ts';

export interface OpportunityRepository {
  listPublic(): Opportunity[];
  findPublicBySlug(slug: string): Opportunity | undefined;
}

const importedRecords = publicDataset.records as Opportunity[];

class LocalOpportunityRepository implements OpportunityRepository {
  listPublic(): Opportunity[] {
    return importedRecords.filter(isPublishableOpportunity);
  }

  findPublicBySlug(slug: string): Opportunity | undefined {
    return this.listPublic().find((opportunity) => opportunity.slug === slug);
  }
}

export const opportunityRepository: OpportunityRepository =
  new LocalOpportunityRepository();

export const opportunitiesV2 = opportunityRepository.listPublic();
