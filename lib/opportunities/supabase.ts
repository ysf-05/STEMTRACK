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
  const endpoint = new URL('/rest/v1/rpc/stemtrack_public_opportunities', url);
  const signal = AbortSignal.timeout(8000);
  const read = () => fetcher(endpoint, {
    method: 'POST', headers: { apikey: config.publishableKey, 'Content-Type': 'application/json' }, body: '{}',
    cache: 'no-store', signal, redirect: 'manual',
  });
  // The RPC is read-only. Allow one retry for an early transport or gateway
  // failure, with both attempts sharing the existing request deadline.
  let response: Response;
  let retried = false;
  try {
    response = await read();
  } catch (error) {
    if (signal.aborted || !(error instanceof TypeError)) throw error;
    response = await read();
    retried = true;
  }
  if (!retried && !signal.aborted && [502, 503, 504].includes(response.status)) {
    await response.body?.cancel();
    response = await read();
  }
  // Workers do not support redirect:'error'. Manual + !ok rejects every 3xx
  // without forwarding the publishable key to a redirected destination.
  // Never include response bodies, URLs, credentials or private data in errors/logs.
  if (!response.ok) throw new Error(`Opportunity read failed (HTTP ${response.status})`);
  const records: unknown = await response.json();
  assertPublicSnapshot(records);
  return createOpportunityRepository(records);
}
