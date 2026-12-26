import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogueResponse } from '../lib/opportunities/catalogue-http.ts';

const { records } = JSON.parse(
  readFileSync(
    new URL('../data/generated/public-opportunities.json', import.meta.url),
  ),
);
const config = {
  STEMTRACK_OPPORTUNITY_SOURCE: 'supabase',
  STEMTRACK_OPPORTUNITY_FAILURE_POLICY: 'static',
  SUPABASE_URL: 'https://catalogue.example',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fixture_only',
};
const request = (path = '/api/catalogue', method = 'GET') =>
  new Request('https://stemtrack.org' + path, {
    method,
    headers: { cookie: 'local-only', authorization: 'drop-me' },
  });

test('the catalogue only exposes validated public records, never the origin credentials or request headers', async (t) => {
  const origin = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(
      String(url),
      'https://catalogue.example/rest/v1/rpc/stemtrack_public_opportunities',
    );
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.cookie, undefined);
    assert.equal(options.headers.authorization, undefined);
    return Response.json(records);
  });
  const reply = await catalogueResponse(
    request('/api/catalogue?url=private'),
    config,
  );
  assert.equal(reply.status, 200);
  assert.match(reply.headers.get('cache-control'), /^private, max-age=60/);
  assert.deepEqual(await reply.json(), records);
  assert.equal(origin.mock.callCount(), 1);
  assert.equal(
    (await catalogueResponse(request('/api/catalogue', 'POST'), config)).status,
    405,
  );
  assert.equal(
    await catalogueResponse(request('/api/catalogue/private'), config),
    null,
  );
  assert.equal(origin.mock.callCount(), 1);
});

test('malformed data is neither cached nor replaced by a seed when the live read fails', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json([{ ...records[0], internalNotes: 'private' }]),
  );
  t.mock.method(console, 'error', () => {});
  const reply = await catalogueResponse(request(), config);
  assert.equal(reply.status, 503);
  assert.equal(reply.headers.get('cache-control'), 'no-store');
  assert.equal(await reply.text(), '');
});

test('only the heartbeat endpoint asks for monitoring state and it tolerates downtime', async (t) => {
  const origin = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(null, { status: 503 }),
  );
  const result = await catalogueResponse(
    request('/api/catalogue-health'),
    config,
  );
  assert.equal(await result.json(), null);
  assert.equal(result.status, 503);
  assert.equal(origin.mock.callCount(), 2);
  assert.equal(
    String(origin.mock.calls[0].arguments[0]),
    'https://catalogue.example/rest/v1/rpc/stemtrack_catalogue_health',
  );
});

test('retired staging previews read only the validated public cache and never inherit Live', async (t) => {
  const local = {
    ...config,
    SUPABASE_URL: 'https://fnadzysokkdvolnrnzbo.supabase.co',
  };
  const origin = t.mock.method(globalThis, 'fetch', async () => {
    throw Error('unexpected network access');
  });
  let current = { at: Date.now(), records };
  const keys = [];
  const store = {
    get: async (k) => {
      keys.push(k);
      return JSON.stringify(current);
    },
    put: async () => {
      throw Error('unexpected cache write');
    },
  };
  const req = (path) =>
    new Request('https://preview-stemtrack.example.workers.dev/api/' + path);
  const serve = (path) =>
    catalogueResponse(req(path), { ...local, PUBLIC_CATALOGUE_CACHE: store });
  assert.deepEqual(await (await serve('catalogue')).json(), records);
  const result = await serve('catalogue-health');
  assert.equal(result.headers.get('X-STEMTRACK-Catalogue'), 'preview-snapshot');
  assert.equal(await result.json(), null);
  assert.deepEqual(keys, [
    'public-v3:https://udyoobilapdbbtyvptjs.supabase.co',
  ]);
  for (const value of [
    { at: Date.now() + 60000, records },
    { at: Date.now() - 86400000, records },
    { at: Date.now(), records: [...records, records[0]] },
  ]) {
    current = value;
    assert.equal((await serve('catalogue')).status, 503);
  }
  assert.equal(origin.mock.callCount(), 0);
  const { previewSnapshot } =
    await import('../lib/opportunities/preview-snapshot.ts');
  assert.equal(
    previewSnapshot(new URL('https://stemtrack.org'), {
      ...local,
      PUBLIC_CATALOGUE_CACHE: store,
    }),
    undefined,
  );
  assert.equal(
    previewSnapshot(new URL(req('catalogue').url), {
      ...config,
      PUBLIC_CATALOGUE_CACHE: store,
    }),
    undefined,
  );
});
