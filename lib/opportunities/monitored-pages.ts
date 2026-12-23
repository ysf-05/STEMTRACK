// Pages come from reviewed registries only. No redirect, link or text from a
// remote page can expand the set of sites contacted by a scheduled check.
export async function readLimited(response: Response, limit: number) {
  if (
    !response.body ||
    Number(response.headers.get('content-length')) > limit
  ) {
    await response.body?.cancel();
    throw Error('size limit');
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = '',
    bytes = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return text + decoder.decode();
    bytes += value.byteLength;
    if (bytes > limit) {
      await reader.cancel();
      throw Error('size limit');
    }
    text += decoder.decode(value, { stream: true });
  }
}

// Fail closed on uncertain directives and respect even stricter disallows.
// A wildcard affecting a Drupal media endpoint need not block /careers.
export function permitsPath(robots: string, path: string) {
  if (
    !/^user-agent\s*:/im.test(robots) ||
    /<html|crawl-delay\s*:/i.test(robots)
  )
    return false;
  for (const line of robots.split(/\r?\n/)) {
    const rule = /^\s*disallow\s*:\s*([^#]+)/i.exec(line)?.[1].trim();
    if (!rule) continue;
    if (rule.length > 512 || rule.includes('%') || !rule.startsWith('/'))
      return false;
    const exact = rule.endsWith('$');
    const parts = (exact ? rule.slice(0, -1) : rule).split('*');
    if (!path.startsWith(parts[0])) continue;
    if (parts.length === 1) {
      if (!exact || path === parts[0]) return false;
      continue;
    }
    const suffix = parts.pop()!;
    if (exact && !path.endsWith(suffix)) continue;
    let pos = parts[0].length,
      matches = true;
    for (const part of parts.slice(1)) {
      const at = path.indexOf(part, pos);
      if (at < 0) {
        matches = false;
        break;
      }
      pos = at + part.length;
    }
    if (
      matches &&
      (exact
        ? pos <= path.length - suffix.length
        : path.indexOf(suffix, pos) >= 0)
    )
      return false;
  }
  return true;
}

export function allowedPageFetcher(
  seeds: { homepage: string }[],
  fetcher: typeof fetch = fetch,
) {
  const approved = new Set(seeds.map((x) => x.homepage));
  const policies = new Map<string, Promise<string>>();
  const request = (url: string) =>
    fetcher(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(10000),
      headers: {
        'User-Agent': 'STEMTRACK discovery (+https://stemtrack.org/contact)',
      },
    });
  async function policy(origin: string) {
    const r = await request(origin + '/robots.txt');
    if (!r.ok || !r.headers.get('content-type')?.includes('text/plain')) {
      await r.body?.cancel();
      throw Error('policy review');
    }
    return readLimited(r, 500000);
  }
  return async (homepage: string) => {
    const url = new URL(homepage);
    if (
      !approved.has(homepage) ||
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port
    )
      throw Error('unapproved origin');
    if (!policies.has(url.origin)) policies.set(url.origin, policy(url.origin));
    if (
      !permitsPath(await policies.get(url.origin)!, url.pathname + url.search)
    )
      throw Error('policy review');
    const response = await request(homepage);
    if (!response.ok) return response;
    return new Response(await readLimited(response, 3_000_000), {
      headers: { 'content-type': response.headers.get('content-type') ?? '' },
    });
  };
}
