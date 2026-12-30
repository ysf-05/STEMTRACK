import { readMonitoring } from './lib/opportunities/heartbeat-reader';
import { previewSnapshot } from './lib/opportunities/preview-snapshot';
import {
  tickProgrammeWatch,
  readProgrammeWatch,
} from './lib/opportunities/programme-monitor';
import { catalogueResponse } from './lib/opportunities/catalogue-http';
import { isProductionDeployment } from './lib/site-config';
import handler from 'vinext/server/fetch-handler';
import type { OpportunitySourceConfig } from './lib/opportunities/source-config';
import { withOpportunityRequest } from './lib/opportunities/request-context';
import {
  applyOpportunityResponsePolicy,
  isApiRequest,
} from './lib/opportunities/response-policy';

function unavailable() {
  return new Response(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Temporarily unavailable | STEMTRACK</title></head><body><main><h1>STEMTRACK is temporarily unavailable</h1><p>We could not load the latest opportunity information. Please try again shortly.</p><a href="/">Try again</a></main></body></html>',
    {
      status: 503,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Retry-After': '60',
        'X-Robots-Tag': 'noindex',
      },
    },
  );
}

/** Thin HTTP safety boundary. Vinext remains responsible for routing and rendering. */
const worker = {
  async scheduled(event: ScheduledController, env: OpportunitySourceConfig) {
    if (!isProductionDeployment || event.cron !== '8,38 * * * *') return;
    if (!env.PUBLIC_CATALOGUE_CACHE)
      throw Error('Programme watch cache not configured');
    // Only refresh the small heartbeat. A catalogue read stays demand-driven.
    await Promise.all([
      tickProgrammeWatch(env.PUBLIC_CATALOGUE_CACHE, event.scheduledTime),
      readMonitoring(env),
    ]);
  },
  async fetch(
    request: Request,
    env: OpportunitySourceConfig,
    ctx: ExecutionContext,
  ) {
    try {
      const url = new URL(request.url);
      if (url.pathname === '/api/programme-watch') {
        if (request.method !== 'GET')
          return new Response(null, { status: 405, headers: { Allow: 'GET' } });
        const checks =
          isProductionDeployment && env.PUBLIC_CATALOGUE_CACHE
            ? await readProgrammeWatch(
                env.PUBLIC_CATALOGUE_CACHE,
                Date.now(),
              ).catch(() => ({}))
            : {};
        return Response.json(checks, {
          headers: {
            'Cache-Control': 'public, max-age=300',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }
      if (
        env.STEMTRACK_OPPORTUNITY_SOURCE === 'supabase' &&
        url.pathname.startsWith('/api/catalogue')
      ) {
        const edge =
          isProductionDeployment && url.pathname === '/api/catalogue'
            ? await caches
                .open('stemtrack-opportunity-data')
                .catch(() => undefined)
            : undefined;
        const response = await catalogueResponse(request, env, edge);
        if (response) return response;
      }
      const response = await withOpportunityRequest(
        () => handler.fetch(request, env, ctx),
        previewSnapshot(url, env),
      );
      const supabase = env.STEMTRACK_OPPORTUNITY_SOURCE === 'supabase';
      // Only a failed page render means the catalogue is down. API routes
      // answer in their own format, so JSON clients never receive HTML.
      if (supabase && response.status >= 500 && !isApiRequest(request, url)) {
        console.error('STEMTRACK_REQUEST_UNAVAILABLE source=supabase');
        return unavailable();
      }
      return applyOpportunityResponsePolicy(response, request.url, supabase);
    } catch (error) {
      if (env.STEMTRACK_OPPORTUNITY_SOURCE !== 'supabase') throw error;
      console.error('STEMTRACK_REQUEST_UNAVAILABLE source=supabase');
      return isApiRequest(request, new URL(request.url))
        ? Response.json(
            { error: 'Service unavailable' },
            {
              status: 503,
              headers: { 'Cache-Control': 'no-store', 'Retry-After': '60' },
            },
          )
        : unavailable();
    }
  },
};
export default worker;
