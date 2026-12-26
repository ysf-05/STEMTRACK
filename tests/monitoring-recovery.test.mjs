import assert from 'node:assert/strict';
import test from 'node:test';
import { monitoringState } from '../lib/opportunities/monitoring.ts';
import { readMonitoring } from '../lib/opportunities/heartbeat-reader.ts';

const clock = Date.parse('2026-12-01T17:30Z');
const mark = {
  environment: 'production',
  lastSuccessAt: '2026-12-01T17:00Z',
  lastAttemptAt: '2026-12-01T17:00Z',
  sourceCount: 124,
  successfulSources: 118,
};
function setup() {
  const values = new Map();
  const config = {
    STEMTRACK_OPPORTUNITY_SOURCE: 'supabase',
    SUPABASE_URL: 'https://status.example',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fixture',
    PUBLIC_CATALOGUE_CACHE: {
      get: async (key) => values.get(key),
      put: async (key, value) => values.set(key, value),
    },
  };
  const read = (fetcher, offset = 0) =>
    readMonitoring(config, fetcher, () => clock + offset);
  return { config, values, read };
}
test('a transient failure retries once, then 100 reads share one sanitized result across requests', async () => {
  const { read, values } = setup();
  let calls = 0;
  const fetcher = async () =>
    ++calls === 1
      ? new Response(null, { status: 503 })
      : Response.json({ ...mark, private: 'secret' });
  for (let i = 0; i <= 100; i++)
    assert.deepEqual(await read(fetcher, i * 5000), {
      heartbeat: mark,
      unavailable: false,
    });
  assert.equal(calls, 2);
  assert.equal([...values.values()][0].includes('secret'), false);
});
test('outages preserve context but never claim a cached success as live or a missing configuration', async () => {
  const { read } = setup();
  await read(async () => Response.json(mark));
  let calls = 0;
  const down = async () => {
    calls++;
    throw new Error('timeout');
  };
  for (const at of [601000, 609000, 701000])
    assert.deepEqual(await read(down, at), {
      heartbeat: mark,
      unavailable: true,
    });
  assert.equal(calls, 2);
  const newer = {
    ...mark,
    lastAttemptAt: '2026-12-01T17:29Z',
    successfulSources: 100,
  };
  assert.deepEqual(await read(async () => Response.json(newer), 800000), {
    heartbeat: newer,
    unavailable: false,
  });
});
test('missing configuration is distinct from rate limiting, a malformed response or a bad key', async () => {
  for (const status of [400, 401, 403, 429]) {
    const { read } = setup();
    let requests = 0;
    const failed = await read(async () => {
      requests++;
      return new Response(null, { status });
    });
    assert.equal(requests, 1);
    assert.deepEqual(failed, { heartbeat: null, unavailable: true });
  }
  const { read, config, values } = setup();
  assert.equal((await read(async () => Response.json({}))).unavailable, true);
  assert.deepEqual(await read(async () => Response.json(null), 190000), {
    heartbeat: null,
    unavailable: false,
  });
  values.clear();
  config.SUPABASE_PUBLISHABLE_KEY = '';
  assert.equal((await read(() => assert.fail())).unavailable, true);
});
test('malformed cache entries and cache write failures do not suppress a real recovery', async () => {
  const { read, config } = setup();
  config.PUBLIC_CATALOGUE_CACHE.get = async () => '{';
  config.PUBLIC_CATALOGUE_CACHE.put = async () => {
    throw Error('KV unavailable');
  };
  assert.deepEqual(await read(async () => Response.json(mark)), {
    heartbeat: mark,
    unavailable: false,
  });
});

test('a failed run with high feed coverage never borrows an earlier success', () => {
  const failed = { ...mark, lastAttemptAt: '2026-12-01T17:29Z' };
  assert.equal(monitoringState(failed, true, new Date(clock)), 'delayed');
  assert.equal(monitoringState(mark, true, new Date(clock)), 'live');
});
