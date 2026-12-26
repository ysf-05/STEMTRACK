import { latestCachedAttempt } from './heartbeat-reader.ts';
import type { PublicOpportunity } from '../../data/types.ts';
import { createOpportunityRepository } from './repository.ts';
import { loadSupabaseOpportunityRepository } from './supabase.ts';
import { loadCachedOpportunitySnapshot, type SharedSnapshotStore } from './snapshot-cache.ts';

export interface OpportunitySourceConfig {
  STEMTRACK_OPPORTUNITY_SOURCE?: string;
  STEMTRACK_OPPORTUNITY_FAILURE_POLICY?: string;
  PUBLIC_CATALOGUE_CACHE?: SharedSnapshotStore;
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
}

export async function resolveOpportunitySource(config: OpportunitySourceConfig, fallback: readonly PublicOpportunity[], fetcher: typeof fetch = fetch, log: (message: string) => void = console.error, snapshotCache?: Cache) {
  const source = config.STEMTRACK_OPPORTUNITY_SOURCE ?? 'static';
  if (source === 'static') return createOpportunityRepository(fallback);
  if (source !== 'supabase') throw new Error('Invalid opportunity source configuration');
  const policy = config.STEMTRACK_OPPORTUNITY_FAILURE_POLICY ?? 'error';
  if (!['error', 'static'].includes(policy)) throw new Error('Invalid opportunity failure policy');
  try {
    if (!config.SUPABASE_URL || !config.SUPABASE_PUBLISHABLE_KEY) throw new Error('Missing Supabase public-read configuration');
    const credentials = { url: config.SUPABASE_URL, publishableKey: config.SUPABASE_PUBLISHABLE_KEY };
    const readOrigin = () => loadSupabaseOpportunityRepository(credentials, fetcher);
    return await (snapshotCache
      ? loadCachedOpportunitySnapshot(snapshotCache, new URL(credentials.url).origin, readOrigin, Date.now, config.PUBLIC_CATALOGUE_CACHE, await latestCachedAttempt(config))
      : readOrigin());
  } catch (error) {
    const known = ['Missing Supabase public-read configuration', 'Invalid public opportunity snapshot', 'Duplicate public opportunity identity', 'Invalid Supabase project URL', 'A Supabase publishable key is required; privileged and legacy keys are not accepted'];
    const message = error instanceof Error ? error.message : '';
    const reason = known.includes(message) ? message : /^Opportunity read failed \(HTTP \d{3}\)$/.test(message) ? message : error instanceof Error && error.name === 'TimeoutError' ? 'timeout' : 'transport-or-response-error';
    log(`STEMTRACK_OPPORTUNITY_SOURCE_FAILURE policy=${policy} reason=${reason}`);
    if (policy === 'static') return createOpportunityRepository(fallback);
    throw new Error('Opportunity data is temporarily unavailable. Please try again shortly.');
  }
}
