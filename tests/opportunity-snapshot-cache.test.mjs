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

function setup() {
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
    read: (fetchSnapshot, project = origin) =>
      loadCachedOpportunitySnapshot(cache, project, fetchSnapshot, () => now),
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
