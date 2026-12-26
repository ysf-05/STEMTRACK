import type { OpportunitySourceConfig } from './source-config.ts';
import { assertPublicSnapshot } from './record-contract.ts';
import { createOpportunityRepository } from './repository.ts';

// Cloudflare preview builds still carry the retired staging binding. Only these
// builds may read the already-public catalogue. No origin request, credentials,
// cache writes, or untrusted keys. Never relax the production error policy.
export function previewSnapshot(url: URL, config: OpportunitySourceConfig) {
  const store = config.PUBLIC_CATALOGUE_CACHE;
  if (
    !url.hostname.endsWith('.workers.dev') ||
    config.STEMTRACK_OPPORTUNITY_SOURCE !== 'supabase' ||
    config.SUPABASE_URL?.replace(/\/$/, '') !==
      'https://fnadzysokkdvolnrnzbo.supabase.co' ||
    !store
  )
    return undefined;
  return async () => {
    const raw = await store.get(
      'public-v3:https://udyoobilapdbbtyvptjs.supabase.co',
    );
    if (!raw) throw Error('No public preview snapshot');
    const { at, records } = JSON.parse(raw);
    const age = Date.now() - at;
    if (!Number.isSafeInteger(at) || age < 0 || age >= 86400000)
      throw Error('Expired preview snapshot');
    assertPublicSnapshot(records);
    return createOpportunityRepository(records);
  };
}
