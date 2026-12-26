// Opt-in integration test. Only disposable local Postgres, never a hosted target.
// Reuse one set of real HTTP responses to distinguish idempotency from changes
// to live postings and intermittent application failures between two runs.
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

if (
  process.env.STEMTRACK_CATALOGUE_DATABASE_URL ||
  process.env.STEMTRACK_LOCAL_CATALOGUE_DIRECTORY
)
  throw Error('Run this test without database configuration');
const studentBoards = [
  'neptune-medical',
  'heartflow',
  'legend-biotech',
  'element-biosciences',
  'cell-signaling',
  'precision-aq',
  'tactile-medical',
  'shyftlabs',
  'ifm',
  'abbvie',
];
const boards = process.argv.includes('--targeted')
  ? studentBoards
  : [
      ...studentBoards,
      'langan-environmental',
      'veeva-consulting',
      'general-proximity',
      'billiontoone',
      'ekimetrics',
      'rivian-vw',
      'quantumdiamonds',
      'allen-ai',
      'biohub',
      'ammobia',
      'panther-life-sciences',
      'toyota-research',
      'commonwealth-fusion-systems',
      'octopus-energy',
      'mytos',
      'figma',
      'bioagilytix',
      'basecamp-research',
      'genesis-molecular-ai',
      'owkin',
      'masdar',
    ];
const dir = await mkdtemp(join(tmpdir(), 'stemtrack-rehearsal-'));
process.env.STEMTRACK_SYNC_ARTIFACTS = dir;
process.argv.splice(2, Infinity, 'sync', 'local', ...boards);
const realFetch = globalThis.fetch;
const log = console.log;
const cache = new Map();
const counts = new Map();
try {
  for (const pass of ['live', 'replay']) {
    const rows = [];
    const misses = [];
    globalThis.fetch = async (input, options = {}) => {
      const method = options.method ?? 'GET';
      assert.ok(['HEAD', 'GET'].includes(method));
      const url = new URL(input);
      assert.equal(url.protocol, 'https:');
      const id = method + ' ' + url.href;
      if (pass === 'replay') {
        const recorded = cache.get(id);
        if (!cache.has(id)) misses.push(url.hostname);
        if (!recorded) throw Error('Unavailable during real check');
        return new Response(recorded.bytes, recorded);
      }
      try {
        const response = await realFetch(input, options);
        // A cloned stream leaves cancellation waiting for the other consumer.
        // Materialise the rehearsal's public body once and retain no cookies.
        const bytes =
          response.ok && response.body ? await response.arrayBuffer() : null;
        if (!response.ok) await response.body?.cancel();
        const headers = new Headers();
        for (const name of ['content-type', 'location', 'retry-after']) {
          if (response.headers.has(name))
            headers.set(name, response.headers.get(name));
        }
        const recorded = { bytes, headers, status: response.status };
        cache.set(id, recorded);
        return new Response(bytes, recorded);
      } catch (error) {
        cache.set(id, null);
        throw error;
      }
    };
    console.log = (line) => rows.push(JSON.parse(line));
    await import('../scripts/opportunities/local-backfill.mjs?' + pass);
    const run = rows.find((row) => row.event === 'run');
    assert.equal(run?.successful, boards.length);
    assert.deepEqual(misses, []);
    for (const source of boards) {
      const feed = rows.find(
        (row) => row.event === 'feed' && row.source === source,
      );
      const result = rows.find((row) => !row.event && row.source === source);
      assert.ok(feed?.complete && result && !result.error);
      const {
        raw,
        earlyCareerCandidates,
        detailRetrieved,
        blockedDetailsDeferred = 0,
      } = feed;
      const {
        added = 0,
        updated = 0,
        scheduledRechecks = 0,
        applicationLinksVerified = 0,
        undergraduateAdditions = 0,
        held = 0,
      } = result;
      log(
        JSON.stringify({
          pass,
          source,
          raw,
          earlyCareerCandidates,
          detailRetrieved,
          blockedDetailsDeferred,
          applicationLinksVerified,
          added,
          updated,
          scheduledRechecks,
          undergraduateAdditions,
          held,
        }),
      );
      if (pass === 'live') counts.set(source, added);
      else {
        assert.equal(added, 0, 'Duplicate on replay for ' + source);
        assert.equal(
          updated + scheduledRechecks,
          counts.get(source),
          'Missing recheck decision for ' + source,
        );
        assert.equal(result.retired, 0);
      }
    }
  }
  assert.ok(
    [...counts.values()].some((n) => n > 0),
    'No applications verified in this sample. Review before release.',
  );
} finally {
  console.log = log;
  globalThis.fetch = realFetch;
  await rm(dir, { recursive: true, force: true });
}
