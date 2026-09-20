/** Preview host protection is independent of shared Cloudflare build variables. */
export function applyOpportunityResponsePolicy(response: Response, requestUrl: string, supabase: boolean) {
  const preview = new URL(requestUrl).hostname.endsWith('.workers.dev');
  const dynamic = /text\/html|text\/x-component|xml/.test(response.headers.get('content-type') ?? '');
  if (!preview && !(supabase && dynamic)) return response;
  const headers = new Headers(response.headers);
  if (preview) headers.set('X-Robots-Tag', 'noindex');
  if (supabase && dynamic) headers.set('Cache-Control', 'private, no-store');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
