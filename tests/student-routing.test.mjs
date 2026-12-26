import test from 'node:test';
import assert from 'node:assert/strict';
import {
  collectSubscription,
  confirmMissingPostings,
  reconcileSource,
  sources,
} from '../scripts/opportunities/source-pilot.ts';
import { recentlyVerified, thisWeek } from '../lib/opportunities/freshness.ts';
const source = 'aecom';
const job = (id) => ({
  id,
  name: 'Undergraduate research internship',
  company: { identifier: sources[source].board },
  visibility: 'PUBLIC',
  language: { code: 'en' },
  location: { city: 'London', country: 'gb' },
});
const list = (jobs = [job('1')]) =>
  Response.json({ totalFound: jobs.length, offset: 0, content: jobs });
const tracked = new Set(['1', '2']);
const inactive = () => Response.json({ ...job('2'), active: false });
const active = () => Response.json({ ...job('2'), active: true });
const run = (detail, search = list) =>
  collectSubscription(source, tracked, async (url) =>
    new URL(url).searchParams.has('q') ? search() : detail(),
  );
const day = (n) => new Date(Date.UTC(2026, 11, n)).toISOString();

test('student queries merge overlaps and account for every linked posting even outside the search', async () => {
  const result = await run(active);
  assert.equal(result.complete, true, result.error);
  assert.deepEqual(
    result.postings.map((j) => j.id),
    ['1', '2'],
  );
  assert.equal(result.subscription.lookups, 1);
  assert.equal(result.subscription.scanned, 4);
  const state = reconcileSource(
    {
      inventory: Array.from({ length: 120 }, (_, i) => String(i)),
      observations: [],
    },
    result,
    tracked,
  );
  assert.equal(state.error, undefined);
  assert.deepEqual(state.inventory, ['1', '2']);
  assert.equal(state.observations.length, 2);
  assert.deepEqual(reconcileSource(state, result, tracked), state);
});

test('recover summer and market-specific interns without adding a global intern scan', async () => {
  for (const [board, term, region] of [
    ['ramboll', 'summer', null],
    ['bosch', 'intern', 'us'],
    ['sgs', 'intern', 'us'],
    ['eurofins', 'intern', 'us'],
    ['intuitive', 'intern', 'us'],
    ['abbvie', 'intern', 'sa'],
  ]) {
    const result = await collectSubscription(board, new Set(), async (url) => {
      const params = new URL(url).searchParams;
      const extra = params.get('q') === term;
      assert.equal(params.get('country'), extra ? region : null);
      return list(
        extra
          ? [
              {
                ...job('42'),
                name: 'Microbiology Intern',
                location: { country: region ?? 'us' },
                company: { identifier: sources[board].board },
              },
            ]
          : [],
      );
    });
    assert.equal(result.complete, true, result.error);
    assert.deepEqual(
      result.postings.map((j) => j.id),
      ['42'],
    );
  }
});

test('a blocked, incomplete or unrecognised subscription never supplies closure evidence', async () => {
  const base = reconcileSource(
    { observations: [] },
    { ...(await run(active)), collectedAt: day(1) },
    tracked,
  );
  for (const snap of [
    await run(() => new Response(null, { status: 403 })),
    await run(() =>
      Response.json({
        ...job('2'),
        active: false,
        company: { identifier: 'wrong' },
      }),
    ),
    await run(() => Response.json({ ...job('3'), active: false })),
    await run(active, () =>
      Response.json({ totalFound: 2, offset: 0, content: [job('1')] }),
    ),
    await run(active, () => list([job('1'), job('1')])),
    await run(active, () =>
      Response.json({
        totalFound: 5000,
        offset: 0,
        content: Array.from({ length: 100 }, (_, i) => job(String(i))),
      }),
    ),
  ]) {
    assert.equal(snap.complete, false);
    const state = reconcileSource(
      base,
      { ...snap, collectedAt: day(2) },
      tracked,
    );
    assert.ok(state.error);
    assert.equal(state.lastSuccess, day(1));
    assert.deepEqual(state.observations, base.observations);
  }
});
test('inactive needs two separated checks and an independent vacancy confirmation', async () => {
  const base = reconcileSource(
    { observations: [] },
    { ...(await run(active)), collectedAt: day(1) },
    tracked,
  );
  const neg = await run(inactive);
  const missing = reconcileSource(
    base,
    { ...neg, collectedAt: day(2) },
    tracked,
  );
  const item = (state) => state.observations.find((r) => r.posting.id === '2');
  assert.equal(item(missing).needsClosureCheck, false);
  const again = reconcileSource(
    missing,
    { ...neg, collectedAt: day(3) },
    tracked,
  );
  assert.ok(item(again).needsClosureCheck);
  for (const response of [
    active,
    () => Response.json({ ...job('3'), active: false }),
    () => new Response(null, { status: 503 }),
  ]) {
    assert.equal(
      item(await confirmMissingPostings(again, source, response, tracked))
        .status,
      'stale',
    );
  }
  assert.equal(
    item(await confirmMissingPostings(again, source, inactive, tracked)).status,
    'closed',
  );
  const untracked = reconcileSource(
    again,
    {
      ...neg,
      collectedAt: day(4),
      subscription: { ...neg.subscription, negatives: [] },
    },
    tracked,
  );
  assert.equal(
    item(await confirmMissingPostings(untracked, source, inactive, tracked))
      .status,
    'stale',
  );
  const mass = reconcileSource(
    base,
    {
      ...neg,
      collectedAt: day(2),
      subscription: {
        ...neg.subscription,
        tracked: 8,
        negatives: ['2', '3', '4', '5', '6'],
      },
    },
    tracked,
  );
  assert.match(mass.error, /mass removal/);
});
test('fresh verification never inferred from date added, future dates, or a warning', () => {
  const now = new Date(day(10));
  assert.equal(thisWeek(day(4), now), true);
  for (const date of [day(3), day(11), '', undefined])
    assert.equal(thisWeek(date, now), false);
  assert.equal(
    recentlyVerified(
      { lastVerified: day(8), sourceAvailability: 'warning' },
      now,
    ),
    false,
  );
  assert.equal(recentlyVerified({ dateAdded: day(8) }, now), false);
  assert.equal(recentlyVerified({ lastVerified: day(8) }, now), true);
});

import { sortOpportunities } from '../lib/filters.ts';
test('same-day intakes rotate employers without moving a role to a different date', () => {
  const rows = ['A', 'A', 'A', 'B', 'C', 'D'].map((companyName, i) => ({
    id: String(i),
    companyName,
    dateAdded: day(i < 5 ? 4 : 3).slice(0, 10),
  }));
  assert.deepEqual(
    sortOpportunities(rows, 'recent').map((x) => x.id),
    ['0', '3', '4', '1', '2', '5'],
  );
});

import { opportunityRoleCategory as category } from '../lib/opportunities/role-category.ts';
test('classify by actual job even inside a laboratory employer', () => {
  for (const [title, expected] of [
    ['Data & Information Technology Internship', 'technology'],
    ['Data Analytics & Enablement Intern', 'technology'],
    ['Lab Internship', 'research'],
    ['Embedded System Intern', 'engineering'],
    ['Sustainability Internship', 'sustainability'],
  ])
    assert.equal(
      category({ title, summary: '', industries: ['Biotechnology'] }),
      expected,
    );
});
