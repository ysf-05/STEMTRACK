import 'server-only';
import { readMonitoring } from './heartbeat-reader.ts';

import { cache } from 'react';
import { env } from 'cloudflare:workers';
import publicDataset from '../../data/generated/public-opportunities.json' with { type: 'json' };
import type { PublicOpportunity } from '../../data/types.ts';
import {
  resolveOpportunitySource,
  type OpportunitySourceConfig,
} from './source-config.ts';
import {
  requestOpportunitySnapshot,
  usingPreviewSnapshot,
} from './request-context.ts';
import { isProductionDeployment } from '../site-config';

/**
 * Request-scoped snapshot shared by HTML, metadata and client props. Runtime
 * Worker bindings, not build-time inlining. No persistent cache or assumed ISR.
 */
export const loadOpportunityRepository = cache(async () => {
  return requestOpportunitySnapshot(async () => {
    const config = env as OpportunitySourceConfig;
    const snapshotCache =
      isProductionDeployment &&
      config.STEMTRACK_OPPORTUNITY_SOURCE === 'supabase' &&
      typeof caches !== 'undefined'
        ? await caches.open('stemtrack-opportunity-data').catch(() => undefined)
        : undefined;
    return resolveOpportunitySource(
      config,
      publicDataset.records as PublicOpportunity[],
      fetch,
      console.error,
      snapshotCache,
    );
  });
});

/** Optional monitoring metadata must never make the Tracker unavailable. */
export const loadOpportunityMonitoring = cache(async () => {
  const config = env as OpportunitySourceConfig;
  return usingPreviewSnapshot() ? null : readMonitoring(config);
});
