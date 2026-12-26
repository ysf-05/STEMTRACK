import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { loadCachedOpportunitySnapshot } from '../lib/opportunities/snapshot-cache.ts';
import { createOpportunityRepository } from '../lib/opportunities/repository.ts';

const { records } = JSON.parse(
  readFileSync(
    new URL('../data/generated/public-opportunities.json', import.meta.url),
  ),
);
const repository = createOpportunityRepository(records);
const origin = 'https://production.example';
const hour = 3600_000;

function setup(shared) {
  let now = 1_800_000_000_000;
  const data = new Map();
  const cache = {
    async match(key) {
      const hit = data.get(key.url);
      return hit?.until > now ? hit.response.clone() : undefined;
    },
    async put(key, response) {
      const seconds = Number(
        response.headers.get('Cache-Control').split('=').at(-1),
      );
      data.set(key.url, { response, until: now + seconds * 1000 });
    },
  };
  return {
    read: (fetchSnapshot, project = origin, sync = 0) =>
      loadCachedOpportunitySnapshot(
        cache,
        project,
        fetchSnapshot,
        () => now,
        shared,
        sync,
      ),
    advance: (ms) => {
      now += ms;
    },
  };
}

test('repeated requests reuse a validated public snapshot and isolate projects', async () => {
  const { read, advance } = setup();
  let requests = 0;
  const upstream = async () => {
    requests++;
    return repository;
  };
  for (let i = 0; i < 100; i++)
    assert.equal((await read(upstream)).listPublic()[0].id, records[0].id);
  assert.equal(requests, 1);
  await read(upstream, 'https://staging.example');
  advance(6 * hour);
  await read(upstream);
  assert.equal(requests, 3);
});

test('failed refreshes back off and can only serve the last successful snapshot for 24 hours', async () => {
  const { read, advance } = setup();
  let requests = 0;
  const restricted = async () => {
    requests++;
    throw Error('Opportunity read failed (HTTP 402)');
  };
  await read(async () => repository);
  advance(6 * hour);
  assert.equal((await read(restricted)).listPublic()[0].id, records[0].id);
  assert.equal((await read(restricted)).listPublic()[0].id, records[0].id);
  assert.equal(requests, 1);
  advance(18 * hour);
  await assert.rejects(read(restricted), /HTTP 402/);
  await assert.rejects(read(restricted), /HTTP 402/);
  assert.equal(requests, 2);
});

test('cold regions share a validated public snapshot without restarting its age', async () => {
  const values = new Map();
  const shared = {
    async get(key) {
      return values.get(key);
    },
    async put(key, value) {
      values.set(key, value);
    },
  };
  let reads = 0;
  const originRead = async () => {
    reads++;
    return repository;
  };
  await setup(shared).read(originRead);
  const other = setup(shared);
  other.advance(2.9 * hour);
  await other.read(originRead);
  assert.equal(reads, 1);
  other.advance(0.2 * hour);
  await other.read(originRead);
  assert.equal(reads, 2);
  await setup(shared).read(originRead, 'https://different.example');
  assert.equal(reads, 3);
  for (const k of values.keys())
    values.set(k, '{"at":1800000000000,"records":[{"private":true}]}');
  await setup(shared).read(originRead);
  assert.equal(reads, 4);
  const offline = setup(shared);
  offline.advance(24 * hour);
  await assert.rejects(
    offline.read(async () => {
      throw Error('offline');
    }),
    /offline/,
  );
});

test('a project quota rejection backs off across regions and expires without a deployment', async () => {
  const values = new Map();
  const shared = {
    async get(key) {
      return values.get(key);
    },
    async put(key, value) {
      values.set(key, value);
    },
  };
  let calls = 0;
  const reject = async () => {
    calls++;
    throw Error('Opportunity read failed (HTTP 402)');
  };
  await assert.rejects(setup(shared).read(reject), /HTTP 402/);
  const region = setup(shared);
  await assert.rejects(region.read(reject), /HTTP 402/);
  assert.equal(calls, 1);
  assert.equal(
    (
      await region.read(async () => repository, 'https://unrelated.example')
    ).listPublic().length,
    records.length,
  );
  region.advance(600_001);
  assert.equal(
    (await region.read(async () => repository)).listPublic().length,
    records.length,
  );
});

test('hot Worker reuse follows the validated edge timestamp and cannot leak across projects', async () => {
  const shared = { get: async () => null, put: async () => {} };
  const region = setup(shared);
  const separate = createOpportunityRepository(records.slice(0, 1));
  const first = await region.read(async () => repository);
  assert.equal(
    await region.read(async () => assert.fail('unexpected origin read')),
    first,
  );
  const second = await region.read(
    async () => separate,
    'https://other.example',
  );
  assert.equal(second.listPublic().length, 1);
  assert.equal(
    (
      await region.read(async () => assert.fail('unexpected origin read'))
    ).listPublic().length,
    records.length,
  );
  region.advance(3 * hour);
  assert.equal(await region.read(async () => separate), separate);
});

test('a completed run supersedes fresh edge and shared entries without discarding the fallback or refreshing twice', async () => {
  const kv = new Map();
  const shared = {
    get: async (key) => kv.get(key),
    put: async (key, data) => kv.set(key, data),
  };
  const a = setup(shared),
    b = setup(shared);
  let reads = 0;
  const upstream = async () => {
    reads++;
    return repository;
  };
  const host = 'https://synced.example';
  await a.read(upstream, host);
  await b.read(upstream, host);
  assert.equal(reads, 1);
  a.advance(60_000);
  b.advance(60_000);
  const attempt = 1_800_000_010_000;
  await a.read(upstream, host, attempt);
  await b.read(upstream, host, attempt);
  await a.read(upstream, host, attempt);
  assert.equal(reads, 2);
  a.advance(60_000);
  assert.equal(
    (
      await a.read(
        async () => {
          throw Error('offline');
        },
        host,
        attempt + 60_000,
      )
    ).listPublic().length,
    records.length,
  );
});
