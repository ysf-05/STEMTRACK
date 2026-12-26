import {
  parseMonitoringHeartbeat,
  type MonitoringHeartbeat,
} from './monitoring.ts';
import type { OpportunitySourceConfig } from './source-config.ts';

export type Reading = {
  heartbeat: MonitoringHeartbeat | null;
  unavailable: boolean;
};
const missing: Reading = { heartbeat: null, unavailable: false };
const freshFor = 10 * 60_000;
const keepFor = 48 * 3600;
// Even a sustained outage should not write to KV once per visitor.
const backoff = 3 * 60_000;

// Keep transport failures distinct from a configured RPC with no completed runs.
// Only the five public fields are retained. Never copy a raw RPC response to KV.
function publicHeartbeat(value: unknown) {
  const row = parseMonitoringHeartbeat(value);
  if (!row) return null;
  const {
    environment,
    lastAttemptAt,
    lastSuccessAt,
    sourceCount,
    successfulSources,
  } = row;
  return {
    environment,
    lastAttemptAt,
    lastSuccessAt,
    sourceCount,
    successfulSources,
  };
}

export async function readMonitoring(
  config: OpportunitySourceConfig,
  fetcher = fetch,
  clock = Date.now,
): Promise<Reading> {
  if (config.STEMTRACK_OPPORTUNITY_SOURCE !== 'supabase') return missing;
  const unavailable: Reading = { heartbeat: null, unavailable: true };
  if (
    !config.SUPABASE_URL ||
    !config.SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_')
  )
    return unavailable;
  let base;
  try {
    base = new URL(config.SUPABASE_URL);
    if (
      base.username ||
      base.password ||
      (base.protocol !== 'https:' &&
        !(
          base.protocol === 'http:' &&
          ['localhost', '127.0.0.1'].includes(base.hostname)
        ))
    )
      return unavailable;
  } catch {
    return unavailable;
  }
  // Local development RPCs are ephemeral. Do not persist test data in KV.
  const store =
    base.protocol === 'https:' ? config.PUBLIC_CATALOGUE_CACHE : undefined;
  const key = 'health-v1:' + base.origin;
  let last: MonitoringHeartbeat | null = null;
  if (store) {
    try {
      const value = await store.get(key);
      if (value) {
        const entry = JSON.parse(value);
        const age = clock() - entry.at;
        const heartbeat = publicHeartbeat(entry.heartbeat);
        if (
          Number.isSafeInteger(entry.at) &&
          age >= 0 &&
          age < keepFor * 1000 &&
          (entry.heartbeat === null || heartbeat)
        ) {
          last = heartbeat;
          if (entry.unavailable === true && age < backoff)
            return { heartbeat, unavailable: true };
          if (
            entry.unavailable === false &&
            age < (heartbeat ? freshFor : backoff)
          )
            return { heartbeat, unavailable: false };
        }
      }
    } catch {
      /* The primary source is still available on a KV miss. */
    }
  }
  async function save(result: Reading) {
    if (store) {
      try {
        await store.put(key, JSON.stringify({ ...result, at: clock() }), {
          expirationTtl: keepFor,
        });
      } catch {
        /* Cache failure cannot discard a valid reading. */
      }
    }
    return result;
  }
  const endpoint = new URL('/rest/v1/rpc/stemtrack_catalogue_health', base);
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetcher(endpoint, {
        method: 'POST',
        headers: {
          apikey: config.SUPABASE_PUBLISHABLE_KEY,
          'Content-Type': 'application/json',
        },
        body: '{}',
        cache: 'no-store',
        redirect: 'manual',
        signal: AbortSignal.timeout(attempt === 0 ? 2600 : 1900),
      });
      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined);
        if ([502, 503, 504].includes(response.status)) continue;
        break;
      }
      const payload: unknown = await response.json();
      if (payload === null) return save(missing);
      const heartbeat = publicHeartbeat(payload);
      if (
        !heartbeat ||
        (last &&
          Date.parse(heartbeat.lastAttemptAt) < Date.parse(last.lastAttemptAt))
      )
        break;
      return save({ heartbeat, unavailable: false });
    } catch (error) {
      if (error instanceof SyntaxError) break;
    }
  }
  return save({ heartbeat: last, unavailable: true });
}

// The same tiny read used for status also invalidates the three-hour snapshot.
// Never call Postgres from here. A KV outage leaves the normal TTL in force.
let watermark: { origin: string; attempt: number; expires: number } | undefined;
export async function latestCachedAttempt(
  config: OpportunitySourceConfig,
  now = Date.now(),
) {
  if (!config.PUBLIC_CATALOGUE_CACHE || !config.SUPABASE_URL) return 0;
  try {
    const origin = new URL(config.SUPABASE_URL).origin;
    if (watermark?.origin === origin && watermark.expires > now)
      return watermark.attempt;
    const raw = await config.PUBLIC_CATALOGUE_CACHE.get('health-v1:' + origin);
    const row = raw && publicHeartbeat(JSON.parse(raw).heartbeat);
    const at =
      row && row.environment === 'production'
        ? Date.parse(row.lastAttemptAt)
        : 0;
    const attempt = at > 0 && at <= now ? at : 0;
    watermark = { origin, attempt, expires: now + 120_000 };
    return attempt;
  } catch {
    return 0;
  }
}
