import assert from 'node:assert/strict';
import test from 'node:test';
import { reconcileSource } from '../scripts/opportunities/source-pilot.ts';
import {
  detailDue,
  deferRejection,
  deferApplicationCheck,
  scanQuality,
} from '../scripts/opportunities/scan-efficiency.mjs';
import { verificationOutcomes } from '../scripts/opportunities/rechecks.mjs';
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

import {
  greenhouseTriage,
  validateStudentBoard,
} from '../scripts/opportunities/source-pilot.ts';
import { classifyDetail } from '../scripts/opportunities/smart-detail-review.mjs';

test('office evidence resolves state abbreviations while conflicting country evidence blocks intake', () => {
  const posting = {
    title: 'Design Engineer Intern',
    location: { name: 'San Jose, CA' },
  };
  assert.deepEqual(greenhouseTriage(posting).countries, []);
  const office = { ...posting, offices: [{ location: 'California' }] };
  assert.deepEqual(greenhouseTriage(office).countries, ['US']);
  const metadata = (value) => [{ name: 'Country', value }];
  assert.deepEqual(
    greenhouseTriage({ ...office, metadata: metadata('Canada') }).countries,
    [],
  );
  assert.deepEqual(
    greenhouseTriage({ ...office, metadata: metadata('India') }).countries,
    [],
  );
  assert.deepEqual(
    greenhouseTriage({
      ...posting,
      location: { name: 'Toronto' },
      metadata: metadata('Canada'),
    }).countries,
    ['CA'],
  );
  assert.throws(
    () =>
      validateStudentBoard('asteraearlycareer2027', {
        company_name: 'Astera Labs Early Career - North America 2027',
        metadata: [],
      }),
    /Unverified/,
  );
  assert.throws(
    () =>
      validateStudentBoard('tenstorrentuniversity', {
        company_name: 'Unrelated',
      }),
    /Unverified/,
  );
});

test('an explicit cross-country posting keeps both countries and date evidence must be current', () => {
  const location = 'Austin, Texas, United States; Toronto, Ontario, Canada';
  const title = 'Software Engineer Intern';
  const posting = {
    id: '123',
    title,
    sourceUrl:
      'https://job-boards.greenhouse.io/tenstorrentuniversity/jobs/123',
    location,
    triage: greenhouseTriage({ title, location: { name: location } }),
  };
  const inspect = (date) =>
    classifyDetail(
      'tenstorrent-university',
      {
        posting,
        status: 'pending verification',
        history: [],
        lastSeen: time(0),
        firstSeen: time(0),
      },
      {
        inline: {
          content:
            'Design and test software. Currently pursuing a bachelor’s degree in computer science. Applications will be open until ' +
            date +
            '.',
        },
      },
      time(0),
      { allStages: true },
    );
  const review = inspect('7 January 2027').row.eligibilityReview;
  assert.deepEqual(review.countries.sort(), ['CA', 'US']);
  assert.equal(review.deadline, '2027-01-07');
  assert.throws(() => inspect('30 November 2026'), /closed deadline/);
});

import { collectSmartDetails } from '../scripts/opportunities/collect-smart-details.mjs';
test('current inline details use the same batch, independent of file timestamps or a previous run', async (t) => {
  const job = {
    id: 125,
    title: 'Software Engineer Intern',
    absolute_url: 'https://job-boards.greenhouse.io/earlycareers-px/jobs/125',
    location: { name: 'London, United Kingdom' },
    content: 'Engineering design',
  };
  let jobs = [job];
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ jobs, meta: { total: jobs.length } }),
  );
  const collect = async () => {
    const batch = { memoryOnly: true, details: new Map() };
    await collectSmartDetails(['physicsx-internships'], new Set(), [], batch);
    return batch;
  };
  const first = await collect();
  assert.equal(first.details.get('125').inline.content, 'Engineering design');
  assert.deepEqual(first.snapshot.detailIds, ['125']);
  jobs = [];
  const second = await collect();
  assert.equal(second.details.size, 0);
  assert.deepEqual(second.snapshot.detailIds, []);
});

test('only recent, unchanged, bound applications on complete inline sources may be deferred', () => {
  const original = {
    posting_id: '42',
    availability: 'active',
    record: {
      id: 'opp-42',
      sourcePlatform: 'greenhouse-test',
      sourceJobId: '42',
      sourceUrl: 'https://example.org/42',
      lastVerified: '2026-12-03',
      deadlineType: 'Not stated',
      publish: true,
      verified: true,
      reviewStatus: 'Approved',
      contentPolicyStatus: 'Clear',
      firstSeenAt: time(1),
      lastSeenAt: time(50),
    },
  };
  const row = {
    status: 'active',
    revision: 'rev',
    detailDigest: 'digest',
    posting: { id: '42', sourceUrl: original.record.sourceUrl },
  };
  const input = {
    provider: 'greenhouse',
    original,
    prior: row,
    row,
    hash: 'digest',
    checkedAt: time(74),
  };
  const check = (patch) => deferApplicationCheck({ ...input, ...patch });
  assert.equal(check({}), true);
  assert.equal(check({ provider: 'lever' }), true);
  assert.equal(check({ provider: 'ashby' }), true);
  for (const patch of [
    { provider: 'smartrecruiters' },
    { provider: 'workday' },
    { previousCheck: { status: 'unconfirmed' } },
    { prior: { ...row, status: 'stale' } },
    { prior: { ...row, missingSince: time(23) } },
    { row: { ...row, revision: 'changed' } },
    { hash: 'changed' },
    { row: { ...row, status: 'held' } },
    { original: { ...original, availability: 'closed' } },
    { original: { ...original, posting_id: null } },
    { checkedAt: time(49) },
    { checkedAt: time(146) },
  ])
    assert.equal(check(patch), false, JSON.stringify(patch));
  for (const delta of [
    { lastSeenAt: 'invalid' },
    { reviewStatus: 'Held' },
    { deadline: '2026-12-08' },
    { deadlineType: 'Fixed' },
    { sourceUrl: 'https://example.org/other' },
    { lastVerified: '2026-11-01' },
  ]) {
    assert.equal(
      check({
        original: { ...original, record: { ...original.record, ...delta } },
      }),
      false,
    );
  }
  const mature = {
    ...original,
    record: { ...original.record, firstSeenAt: time(-640) },
  };
  assert.equal(check({ original: mature, checkedAt: time(122) }), false);
  const outcomes = new Map([['42', 'scheduled']]);
  assert.deepEqual(
    verificationOutcomes([original], {}, outcomes, time(74)),
    {},
  );
  const previous = verificationOutcomes([original], {}, new Map(), time(62));
  const next = verificationOutcomes([original], previous, outcomes, time(86));
  assert.equal(next['opp-42'].warningSince, time(86));
  assert.equal(next['opp-42'].failedAt, time(62));
  assert.equal(
    verificationOutcomes(
      [{ ...original, availability: 'review' }],
      {},
      outcomes,
      time(74),
    )['opp-42'].status,
    'review',
  );
});
