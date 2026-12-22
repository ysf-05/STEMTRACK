import assert from 'node:assert/strict';
import test from 'node:test';
import { reconcileSource } from '../scripts/opportunities/source-pilot.ts';
import {
  detailDue,
  deferRejection,
  scanQuality,
} from '../scripts/opportunities/scan-efficiency.mjs';
import { syncHeartbeatSql } from '../scripts/opportunities/sync-heartbeat.mjs';

const time = (h) => new Date(Date.UTC(2026, 11, 1, h)).toISOString();
const feed = (h, n) => ({
  collectedAt: time(h),
  source: 'aecom',
  complete: true,
  postings: Array.from({ length: n }, (_, i) => ({
    id: String(i),
    title: 'Role ' + i,
  })),
});

test('compact observations preserve inventory, decisions and complete-feed closure safeguards', () => {
  const legacy = reconcileSource({ observations: [] }, feed(0, 100));
  legacy.observations[22].status = 'held';
  const selected = new Set(['0', '99']);
  const current = reconcileSource(legacy, feed(1, 100), selected);
  assert.equal(current.observations.length, 3);
  assert.equal(current.inventory.length, 100);
  assert.equal(
    current.observations.find((x) => x.posting.id === '22').status,
    'held',
  );
  const next = reconcileSource(current, feed(2, 10), selected);
  assert.match(next.error, /mass removal/);
  assert.deepEqual(next.inventory, current.inventory);
  assert.deepEqual(next.observations, current.observations);
  const partial = reconcileSource(
    next,
    { ...feed(3, 0), complete: false },
    selected,
  );
  assert.deepEqual(partial.inventory, current.inventory);
  const once = reconcileSource(partial, feed(4, 99), selected);
  const twice = reconcileSource(once, feed(29, 99), selected);
  assert.equal(
    twice.observations.find((x) => x.posting.id === '99').needsClosureCheck,
    true,
  );
  const duplicate = feed(30, 100);
  duplicate.postings[1] = duplicate.postings[0];
  assert.match(reconcileSource(twice, duplicate, selected).error, /Duplicate/);
});

test('only recent unchanged rejected candidates can defer a detail, never published roles', () => {
  const [prior] = reconcileSource(
    { observations: [] },
    feed(0, 1),
  ).observations;
  const { posting } = prior;
  assert.equal(detailDue(posting, prior, new Set(), time(1)), true);
  prior.rejectedAt = time(0);
  assert.equal(detailDue(posting, prior, new Set(), time(24)), false);
  assert.equal(detailDue(posting, prior, new Set(), time(48)), true);
  assert.equal(detailDue(posting, prior, new Set(['0']), time(1)), true);
  assert.equal(
    detailDue({ ...posting, title: 'Updated' }, prior, new Set(), time(1)),
    true,
  );
  assert.equal(deferRejection('technical duties review'), true);
  assert.equal(deferRejection('blocked application'), false);
});

test('only quarantined removals within the coverage tolerance are warnings', () => {
  const run = {
    full: true,
    reached: 19,
    planned: 20,
    errors: [{ reason: 'Possible mass removal. Review source health.' }],
  };
  assert.equal(scanQuality(run), 'guarded');
  assert.equal(scanQuality({ ...run, full: false }), 'failed');
  assert.equal(scanQuality({ ...run, reached: 18, planned: 19 }), 'failed');
  assert.equal(
    scanQuality({ ...run, errors: [{ reason: 'network' }] }),
    'failed',
  );
  assert.match(
    syncHeartbeatSql({
      environment: 'production',
      started: time(1),
      attempted: time(2),
      registered: 20,
      successful: 19,
      full: true,
      completedNormally: false,
    }),
    /,null,20,19/,
  );
});
