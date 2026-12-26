import { previewSnapshot } from './preview-snapshot.ts';
import type { OpportunityRepository } from './repository.ts';
import { readMonitoring } from './heartbeat-reader.ts';
import {
  resolveOpportunitySource,
  type OpportunitySourceConfig,
} from './source-config.ts';

const encoded = new WeakMap<OpportunityRepository, string>();

/** Public, anonymous and read-only. Bypass React and never proxy arbitrary URLs or headers. */
export async function catalogueResponse(
  request: Request,
  config: OpportunitySourceConfig,
  edge: Cache | undefined,
) {
  const url = new URL(request.url);
  const pathname = url.pathname;
  if (pathname !== '/api/catalogue' && pathname !== '/api/catalogue-health')
    return null;
  if (request.method !== 'GET' && request.method !== 'HEAD')
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, max-age=60, must-revalidate',
    'X-Content-Type-Options': 'nosniff',
  };
  try {
    const preview = previewSnapshot(url, config);
    if (pathname === '/api/catalogue-health') {
      const { heartbeat, unavailable } = preview
        ? { heartbeat: null, unavailable: false }
        : await readMonitoring(config);
      if (unavailable) {
        headers['Cache-Control'] = 'no-store';
        return new Response(
          request.method === 'HEAD' ? null : JSON.stringify(heartbeat),
          {
            status: 503,
            headers: { ...headers, 'Retry-After': '180' },
          },
        );
      }
      return new Response(
        request.method === 'HEAD' ? null : JSON.stringify(heartbeat),
        {
          headers: preview
            ? { ...headers, 'X-STEMTRACK-Catalogue': 'preview-snapshot' }
            : headers,
        },
      );
    }
    // Never publish a demo fallback when the live source is unavailable.
    const repo = preview
      ? await preview()
      : await resolveOpportunitySource(
          { ...config, STEMTRACK_OPPORTUNITY_FAILURE_POLICY: 'error' },
          [],
          fetch,
          console.error,
          edge,
        );
    let json = encoded.get(repo);
    if (!json) {
      json = JSON.stringify(repo.listPublic());
      encoded.set(repo, json);
    }
    return new Response(request.method === 'HEAD' ? null : json, { headers });
  } catch {
    return new Response(null, {
      status: 503,
      headers: { 'Cache-Control': 'no-store', 'Retry-After': '60' },
    });
  }
}
