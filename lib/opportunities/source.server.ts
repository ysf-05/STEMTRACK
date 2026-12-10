import 'server-only';
import { parseMonitoringHeartbeat } from './monitoring.ts';

import { cache } from 'react';
import { env } from 'cloudflare:workers';
import publicDataset from '../../data/generated/public-opportunities.json' with { type: 'json' };
import type { PublicOpportunity } from '../../data/types.ts';
import {
  resolveOpportunitySource,
  type OpportunitySourceConfig,
} from './source-config.ts';
import { requestOpportunitySnapshot } from './request-context.ts';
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
  if (
    config.STEMTRACK_OPPORTUNITY_SOURCE !== 'supabase' ||
    !config.SUPABASE_URL ||
    !config.SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_')
  )
    return null;
  try {
    const base = new URL(config.SUPABASE_URL);
    if (
      base.username ||
      base.password ||
      (base.protocol !== 'https:' &&
        !(
          base.protocol === 'http:' &&
          ['localhost', '127.0.0.1'].includes(base.hostname)
        ))
    )
      return null;
    const result = await fetch(
      new URL('/rest/v1/rpc/stemtrack_catalogue_health', base),
      {
        method: 'POST',
        headers: {
          apikey: config.SUPABASE_PUBLISHABLE_KEY,
          'Content-Type': 'application/json',
        },
        body: '{}',
        cache: 'no-store',
        redirect: 'manual',
        signal: AbortSignal.timeout(1200),
      },
    );
    return result.ok ? parseMonitoringHeartbeat(await result.json()) : null;
  } catch {
    return null;
  }
});
