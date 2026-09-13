import 'server-only';
import { cache } from 'react';
import publicDataset from '../../data/generated/public-opportunities.json' with { type: 'json' };
import type { PublicOpportunity } from '../../data/types.ts';
import { createOpportunityRepository } from './repository.ts';

/**
 * Sole runtime source adapter. Future database reads belong here, on the server,
 * before returning the same public snapshot. No network calls today.
 */
export const loadOpportunityRepository = cache(async () => {
  return createOpportunityRepository(publicDataset.records as PublicOpportunity[]);
});
