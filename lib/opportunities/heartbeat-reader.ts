import { parseMonitoringHeartbeat } from './monitoring.ts';
import type { OpportunitySourceConfig } from './source-config.ts';

export async function readHeartbeat(config: OpportunitySourceConfig) {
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
}
