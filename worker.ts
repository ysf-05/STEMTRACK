import handler from 'vinext/server/fetch-handler';
import type { OpportunitySourceConfig } from './lib/opportunities/source-config';
import { withOpportunityRequest } from './lib/opportunities/request-context';

function unavailable() {
  return new Response('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Temporarily unavailable | STEMTRACK</title></head><body><main><h1>STEMTRACK is temporarily unavailable</h1><p>We could not load the latest opportunity information. Please try again shortly.</p><a href="/">Try again</a></main></body></html>', {
    status: 503, headers: { 'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store', 'Retry-After':'60', 'X-Robots-Tag':'noindex' },
  });
}

/** Thin HTTP safety boundary. Vinext remains responsible for routing and rendering. */
const worker = {
  async fetch(request: Request, env: OpportunitySourceConfig, ctx: ExecutionContext) {
    try {
      const response = await withOpportunityRequest(() => handler.fetch(request, env, ctx));
      if (env.STEMTRACK_OPPORTUNITY_SOURCE !== 'supabase') return response;
      if (response.status >= 500) {
        console.error('STEMTRACK_REQUEST_UNAVAILABLE source=supabase');
        return unavailable();
      }
      const type = response.headers.get('content-type') ?? '';
      if (/text\/html|text\/x-component|xml/.test(type)) {
        const headers = new Headers(response.headers);
        headers.set('Cache-Control', 'private, no-store');
        return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
      }
      return response;
    } catch (error) {
      if (env.STEMTRACK_OPPORTUNITY_SOURCE !== 'supabase') throw error;
      console.error('STEMTRACK_REQUEST_UNAVAILABLE source=supabase');
      return unavailable();
    }
  },
};
export default worker;
