import { absoluteSiteUrl } from '../site-config.ts';
import { assertPublicSnapshot } from './record-contract.ts';
import {
  createOpportunityRepository,
  type OpportunityRepository,
} from './repository.ts';

export interface SharedSnapshotStore {
  get(key: string): Promise<string | null>;
  put(key: string, data: string, options: { expirationTtl: number }): Promise<void>;
}

const freshFor = 6 * 60 * 60 * 1000;
const keepFor = 24 * 60 * 60;
const retryAfter = 10 * 60;

/** Cache validated public data only. Never cache HTML, RSC or a fallback seed. */
export async function loadCachedOpportunitySnapshot(
  cache: Cache,
  projectOrigin: string,
  readOrigin: () => Promise<OpportunityRepository>,
  now: () => number = Date.now,
  shared?: SharedSnapshotStore,
) {
  const key = new Request(
    absoluteSiteUrl(
      '/_internal/opportunity-snapshot/v2?project=' +
        encodeURIComponent(projectOrigin),
    ),
  );
  const retryKey = new Request(key.url + '&retry=1');
  const sharedKey = 'public-v2:' + projectOrigin;
  const ttl = shared ? 3 * 3600_000 : freshFor;
  let saved: OpportunityRepository | undefined;
  let savedAt = 0;
  async function storeEdge(snapshot: OpportunityRepository, at: number) {
    const remaining = Math.floor(keepFor - (now() - at) / 1000);
    if (remaining <= 0) return;
    await cache.put(key, Response.json(snapshot.listPublic(), {
      headers: { 'Cache-Control': 'public, max-age=' + remaining, 'X-Snapshot-At': String(at) },
    })).catch(() => undefined);
  }
  try {
    const hit = await cache.match(key);
    if (hit) {
      const at = Number(hit.headers.get('X-Snapshot-At'));
      if (at > 0 && at <= now() && now() - at < keepFor * 1000) {
        const records: unknown = await hit.json();
        assertPublicSnapshot(records);
        const repository = createOpportunityRepository(records);
        if (now() - at < ttl) return repository;
        saved = repository;
        savedAt = at;
      }
    }
  } catch {
    // A missing or unreadable cache must not take down the catalogue.
  }

  // An edge miss in another region must not download the whole DB projection.
  // Retain the original timestamp through both layers, including on failure.
  if (shared) {
    try {
      const value = await shared.get(sharedKey);
      if (value) {
        const { at, records } = JSON.parse(value);
        if (Number.isSafeInteger(at) && at > savedAt && at <= now() && now() - at < keepFor * 1000) {
          assertPublicSnapshot(records);
          saved = createOpportunityRepository(records);
          await storeEdge(saved, at);
          if (now() - at < ttl) return saved;
        }
      }
    } catch {
      // Invalid or unavailable KV is a miss. Never serve unvalidated data.
    }
  }

  const retry = await cache.match(retryKey).catch(() => undefined);
  if (retry) {
    if (saved) return saved;
    const status = retry.headers.get('X-Origin-Status') === '402' ? 402 : 503;
    throw new Error(`Opportunity read failed (HTTP ${status})`);
  }

  let snapshot: OpportunityRepository;
  try {
    snapshot = await readOrigin();
  } catch (error) {
    const status =
      error instanceof Error && error.message.endsWith('(HTTP 402)')
        ? 402
        : 503;
    // Cache API does not store all error responses consistently. The marker is
    // internal and records the original status in a header instead.
    await cache
      .put(
        retryKey,
        new Response(null, {
          headers: {
            'Cache-Control': `public, max-age=${retryAfter}`,
            'X-Origin-Status': String(status),
          },
        }),
      )
      .catch(() => undefined);
    if (saved) return saved;
    throw error;
  }

  const at = now();
  const records = snapshot.listPublic();
  assertPublicSnapshot(records);
  await Promise.all([
    storeEdge(snapshot, at),
    shared?.put(sharedKey, JSON.stringify({ at, records }), { expirationTtl: keepFor })
      .catch(() => undefined),
  ]);
  return snapshot;
}
