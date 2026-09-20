import 'server-only';
import { cache } from 'react';
import { env } from 'cloudflare:workers';
import publicDataset from '../../data/generated/public-opportunities.json' with { type: 'json' };
import type { PublicOpportunity } from '../../data/types.ts';
import { resolveOpportunitySource, type OpportunitySourceConfig } from './source-config.ts';
import { requestOpportunitySnapshot } from './request-context.ts';

/**
 * Request-scoped snapshot shared by HTML, metadata and client props. Runtime
 * Worker bindings, not build-time inlining. No persistent cache or assumed ISR.
 */
export const loadOpportunityRepository = cache(async () => {
  return requestOpportunitySnapshot(() => resolveOpportunitySource(env as OpportunitySourceConfig, publicDataset.records as PublicOpportunity[]));
});
