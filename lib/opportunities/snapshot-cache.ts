import { absoluteSiteUrl } from '../site-config.ts';
import { assertPublicSnapshot } from './record-contract.ts';
import {
  createOpportunityRepository,
  type OpportunityRepository,
} from './repository.ts';

const freshFor = 6 * 60 * 60 * 1000;
const keepFor = 24 * 60 * 60;
const retryAfter = 10 * 60;

/** Cache validated public data only. Never cache HTML, RSC or a fallback seed. */
export async function loadCachedOpportunitySnapshot(
  cache: Cache,
  projectOrigin: string,
  readOrigin: () => Promise<OpportunityRepository>,
  now: () => number = Date.now,
) {
  const key = new Request(
    absoluteSiteUrl(
      '/_internal/opportunity-snapshot/v1?project=' +
        encodeURIComponent(projectOrigin),
    ),
  );
  const retryKey = new Request(key.url + '&retry=1');
  let saved: OpportunityRepository | undefined;
  try {
    const hit = await cache.match(key);
    if (hit) {
      const at = Number(hit.headers.get('X-Snapshot-At'));
      if (at > 0 && at <= now() && now() - at < keepFor * 1000) {
        const records: unknown = await hit.json();
        assertPublicSnapshot(records);
        const repository = createOpportunityRepository(records);
        if (now() - at < freshFor) return repository;
        saved = repository;
      }
    }
  } catch {
    // A missing or unreadable cache must not take down the catalogue.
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

  await cache
    .put(
      key,
      Response.json(snapshot.listPublic(), {
        headers: {
          'Cache-Control': `public, max-age=${keepFor}`,
          'X-Snapshot-At': String(now()),
        },
      }),
    )
    .catch(() => undefined);
  return snapshot;
}
