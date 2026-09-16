import { assertPublicSnapshot } from './record-contract.ts';
import { createOpportunityRepository, type OpportunityRepository } from './repository.ts';

export interface SupabaseReadConfig { url: string; publishableKey: string; }

/** HTTP-only adapter; called exclusively by source.server.ts. No SDK/Auth required. */
export async function loadSupabaseOpportunityRepository(config: SupabaseReadConfig, fetcher: typeof fetch = fetch): Promise<OpportunityRepository> {
  const url = new URL(config.url);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname))) throw new Error('Supabase requires HTTPS');
  if (url.username || url.password || url.search || url.hash || url.pathname !== '/') throw new Error('Invalid Supabase project URL');
  if (!config.publishableKey.startsWith('sb_publishable_')) throw new Error('A Supabase publishable key is required; privileged and legacy keys are not accepted');
  // One scalar JSON RPC = one MVCC snapshot, no PostgREST row cap or pagination races.
  const response = await fetcher(new URL('/rest/v1/rpc/stemtrack_public_opportunities', url), {
    method: 'POST', headers: { apikey: config.publishableKey, 'Content-Type': 'application/json' }, body: '{}',
    cache: 'no-store', signal: AbortSignal.timeout(8000), redirect: 'manual',
  });
  // Workers do not support redirect:'error'. Manual + !ok rejects every 3xx
  // without forwarding the publishable key to a redirected destination.
  // Never include response bodies, URLs, credentials or private data in errors/logs.
  if (!response.ok) throw new Error(`Opportunity read failed (HTTP ${response.status})`);
  const records: unknown = await response.json();
  assertPublicSnapshot(records);
  return createOpportunityRepository(records);
}
