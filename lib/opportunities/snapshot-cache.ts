import { absoluteSiteUrl } from '../site-config.ts';
import { assertPublicSnapshot } from './record-contract.ts';
import {
  createOpportunityRepository,
  type OpportunityRepository,
} from './repository.ts';

export interface SharedSnapshotStore {
  get(key: string): Promise<string | null>;
  put(
    key: string,
    data: string,
    options: { expirationTtl: number },
  ): Promise<void>;
}

const freshFor = 6 * 60 * 60 * 1000;
const keepFor = 24 * 60 * 60;
const retryAfter = 10 * 60;

// The edge key and capture timestamp are authoritative. Reuse only a validated
// public projection for the same project and timestamp. Bound to one snapshot
// per Worker isolate. No Request, Response, user data or pending IO is retained.
let recent:
  | { project: string; at: number; repository: OpportunityRepository }
  | undefined;

/** Cache validated public data only. Never cache HTML, RSC or a fallback seed. */
export async function loadCachedOpportunitySnapshot(
  cache: Cache,
  projectOrigin: string,
  readOrigin: () => Promise<OpportunityRepository>,
  now: () => number = Date.now,
  shared?: SharedSnapshotStore,
  latestSync = 0,
) {
  const version = 'v3';
  const key = new Request(
    absoluteSiteUrl(
      '/_internal/opportunity-snapshot/' +
        version +
        '?project=' +
        encodeURIComponent(projectOrigin),
    ),
  );
  const retryKey = new Request(key.url + '&retry=1');
  const sharedKey = 'public-' + version + ':' + projectOrigin;
  const quotaKey = 'quota:' + projectOrigin;
  const ttl = shared ? 3 * 3600_000 : freshFor;
  const isFresh = (at: number) => now() - at < ttl && at >= latestSync;
  let saved: OpportunityRepository | undefined;
  let savedAt = 0;
  async function storeEdge(snapshot: OpportunityRepository, at: number) {
    const remaining = Math.floor(keepFor - (now() - at) / 1000);
    if (remaining <= 0) return;
    await cache
      .put(
        key,
        Response.json(snapshot.listPublic(), {
          headers: {
            'Cache-Control': 'public, max-age=' + remaining,
            'X-Snapshot-At': String(at),
          },
        }),
      )
      .catch(() => undefined);
  }
  try {
    const hit = await cache.match(key);
    if (hit) {
      const at = Number(hit.headers.get('X-Snapshot-At'));
      if (at > 0 && at <= now() && now() - at < keepFor * 1000) {
        if (
          shared &&
          isFresh(at) &&
          recent?.project === projectOrigin &&
          recent.at === at
        ) {
          // A cloned stream can wait for its other reader indefinitely.
          void hit.body?.cancel().catch(() => undefined);
          return recent.repository;
        }
        const records: unknown = await hit.json();
        assertPublicSnapshot(records);
        const repository = createOpportunityRepository(records);
        if (isFresh(at)) {
          if (shared) recent = { project: projectOrigin, at, repository };
          return repository;
        }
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
        if (
          Number.isSafeInteger(at) &&
          at > savedAt &&
          at <= now() &&
          now() - at < keepFor * 1000
        ) {
          assertPublicSnapshot(records);
          saved = createOpportunityRepository(records);
          await storeEdge(saved, at);
          if (isFresh(at)) {
            recent = { project: projectOrigin, at, repository: saved };
            return saved;
          }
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

  // A usage restriction is project-wide. Bound retries even as traffic moves
  // between cold regions. Never suppress another project's reads.
  if (shared) {
    const until = Number(await shared.get(quotaKey).catch(() => null));
    if (until > now() && until <= now() + retryAfter * 1000) {
      if (saved) return saved;
      throw new Error('Opportunity read failed (HTTP 402)');
    }
  }
  let snapshot: OpportunityRepository;
  try {
    snapshot = await readOrigin();
  } catch (error) {
    const status =
      error instanceof Error && error.message.endsWith('(HTTP 402)')
        ? 402
        : 503;
    if (status === 402 && shared) {
      await shared
        .put(quotaKey, String(now() + retryAfter * 1000), {
          expirationTtl: retryAfter,
        })
        .catch(() => undefined);
    }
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
    shared
      ?.put(sharedKey, JSON.stringify({ at, records }), {
        expirationTtl: keepFor,
      })
      .catch(() => undefined),
  ]);
  if (shared) recent = { project: projectOrigin, at, repository: snapshot };
  return snapshot;
}
