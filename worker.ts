import { catalogueResponse } from './lib/opportunities/catalogue-http';
import { isProductionDeployment } from './lib/site-config';
import handler from 'vinext/server/fetch-handler';
import type { OpportunitySourceConfig } from './lib/opportunities/source-config';
import { withOpportunityRequest } from './lib/opportunities/request-context';
import { applyOpportunityResponsePolicy } from './lib/opportunities/response-policy';

function unavailable() {
  return new Response('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Temporarily unavailable | STEMTRACK</title></head><body><main><h1>STEMTRACK is temporarily unavailable</h1><p>We could not load the latest opportunity information. Please try again shortly.</p><a href="/">Try again</a></main></body></html>', {
    status: 503, headers: { 'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store', 'Retry-After':'60', 'X-Robots-Tag':'noindex' },
  });
}

/** Thin HTTP safety boundary. Vinext remains responsible for routing and rendering. */
const worker = {
  async fetch(request: Request, env: OpportunitySourceConfig, ctx: ExecutionContext) {
    try {
      const url = new URL(request.url);
      if (env.STEMTRACK_OPPORTUNITY_SOURCE === 'supabase' && url.pathname.startsWith('/api/catalogue')) {
        const edge = isProductionDeployment && url.pathname === '/api/catalogue'
          ? await caches.open('stemtrack-opportunity-data').catch(() => undefined)
          : undefined;
        const response = await catalogueResponse(request, env, edge);
        if (response) return response;
      }
      const response = await withOpportunityRequest(() => handler.fetch(request, env, ctx));
      const supabase = env.STEMTRACK_OPPORTUNITY_SOURCE === 'supabase';
      if (supabase && response.status >= 500) {
        console.error('STEMTRACK_REQUEST_UNAVAILABLE source=supabase');
        return unavailable();
      }
      return applyOpportunityResponsePolicy(response, request.url, supabase);
    } catch (error) {
      if (env.STEMTRACK_OPPORTUNITY_SOURCE !== 'supabase') throw error;
      console.error('STEMTRACK_REQUEST_UNAVAILABLE source=supabase');
      return unavailable();
    }
  },
};
export default worker;
