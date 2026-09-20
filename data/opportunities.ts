/**
 * Compatibility export for existing feature modules.
 * The actual data boundary is the local opportunity repository.
 */
import publicDataset from './generated/public-opportunities.json' with { type: 'json' };
import type { PublicOpportunity } from './types.ts';
import { createOpportunityRepository } from '../lib/opportunities/repository.ts';

// Compatibility for offline importer tests/tools only. UI receives server data.
export const opportunitiesV2 = createOpportunityRepository(
  publicDataset.records as PublicOpportunity[],
).listPublic();
