import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { database, publicSnapshot, review } from './supabase-support.mjs';
import { verificationOutcomes } from '../scripts/opportunities/rechecks.mjs';
import {
  dueSearchBoards,
  searchBoards,
  reconcileSearch,
} from '../scripts/opportunities/search-sync.mjs';
import { writeSourceSql } from '../scripts/opportunities/source-pilot-store.ts';
import { createOpportunityRepository } from '../lib/opportunities/repository.ts';
import { assertPublicSnapshot } from '../lib/opportunities/record-contract.ts';
import { opportunityRecordLabel } from '../lib/opportunity-presentation.ts';
import { classifyDetail } from '../scripts/opportunities/smart-detail-review.mjs';
import { sourceCandidate } from '../scripts/opportunities/source-promotion.ts';
import { verifyApplicationRoute } from '../scripts/opportunities/application-route.mjs';

const now = new Date();
const daysAgo = (days) =>
  new Date(now.getTime() - days * 86400000).toISOString();

test('two independent checks start one seven-day warning, expiry preserves history and re-verification clears it', async () => {
  const db = await database();
  try {
    for (const sql of [
      'stemtrack-source-pilot',
      'stemtrack-source-availability',
      'stemtrack-rechecks',
      'stemtrack-rechecks',
    ])
      await db.exec(
        await readFile(
          new URL('../supabase/' + sql + '.sql', import.meta.url),
          'utf8',
        ),
      );
    const visible = createOpportunityRepository(
      await publicSnapshot(db),
    ).listCurrent();
    const record = review.find(
      (r) => r.sourceJobId && visible.some((v) => v.id === r.id),
    );
    assert(record);
    const existing = [{ record }];
    const outage = (previous, at) =>
      verificationOutcomes(existing, previous, new Map(), at);
    const seen = async () => {
      const result = await publicSnapshot(db);
      assertPublicSnapshot(result);
      const repo = createOpportunityRepository(result);
      return {
        row: repo.findPublicById(record.id),
        active: repo.listCurrent().some((r) => r.id === record.id),
      };
    };
    const first = outage(undefined, daysAgo(2));
    const early = outage(first, daysAgo(1.9));
    assert.equal(early[record.id].warningSince, undefined);
    const second = outage(early, daysAgo(1));
    assert.equal(second[record.id].warningSince, daysAgo(1));
    const third = outage(second, daysAgo(0));
    assert.deepEqual(third, second);
    const state = (rechecks) => ({
      observations: [],
      rechecks,
      lastRun: daysAgo(0),
    });
    await db.exec(writeSourceSql('aecom', 0, state(first), true));
    assert.equal((await seen()).row.sourceAvailability, undefined);
    await db.exec(writeSourceSql('aecom', 1, state(second), true));
    const warning = await seen();
    assert(warning.active);
    assert.equal(warning.row.sourceAvailability, 'warning');
    assert.equal(opportunityRecordLabel(warning.row), 'Opening unconfirmed');
    assert.equal(warning.row.lastVerified, record.lastVerified);
    const expired = outage(outage(undefined, daysAgo(9)), daysAgo(8));
    await db.exec(writeSourceSql('aecom', 2, state(expired), true));
    assert.equal((await seen()).active, false);
    assert.equal((await seen()).row.slug, record.slug);
    const postingId = record.sourceJobId;
    const success = verificationOutcomes(
      existing,
      expired,
      new Map([[postingId, 'verified']]),
      daysAgo(0),
    );
    assert.deepEqual(success, {});
    await db.query(
      'insert into private.opportunity_source_links values ($1,$2,$3)',
      ['aecom', postingId, record.id],
    );
    const observation = {
      posting: { id: postingId },
      lastSeen: daysAgo(0),
      status: 'active',
      history: [],
    };
    await db.exec(
      writeSourceSql(
        'aecom',
        3,
        { observations: [observation], rechecks: success },
        true,
      ),
    );
    assert.equal((await seen()).row.sourceAvailability, undefined);
    assert((await seen()).active);
    await db.exec(
      writeSourceSql(
        'aecom',
        4,
        {
          observations: [{ ...observation, status: 'stale' }],
          rechecks: second,
        },
        true,
      ),
    );
    assert.equal((await seen()).row.sourceAvailability, 'warning');
    for (const [i, status] of ['review', 'closed'].entries()) {
      const checks = verificationOutcomes(
        existing,
        second,
        new Map([[postingId, status]]),
        daysAgo(0),
      );
      await db.exec(writeSourceSql('aecom', 5 + i, state(checks), true));
      assert.equal((await seen()).row.sourceAvailability, status);
      assert(!(await seen()).active);
    }
    await assert.rejects(
      db.exec(writeSourceSql('aecom', 5, state(second), true)),
    );
    assert.equal((await seen()).row.sourceAvailability, 'closed');
  } finally {
    await db.close();
  }
});

test('all search boards rotate across two UTC days and incomplete searches never establish absence', () => {
  const a = dueSearchBoards(0),
    b = dueSearchBoards(86400000);
  assert.deepEqual([...a, ...b].sort(), [...searchBoards].sort());
  assert.deepEqual(a, dueSearchBoards(2 * 86400000));
  const previous = {
    observations: [
      { posting: { id: 'R1' }, status: 'active', lastSeen: daysAgo(10) },
    ],
  };
  const snap = {
    scope: 'search',
    source: 'airbus',
    postings: [],
    complete: false,
    collectedAt: daysAgo(0),
  };
  const next = reconcileSearch(previous, snap);
  assert.deepEqual(next.observations, previous.observations);
  assert.throws(() => reconcileSearch(previous, { ...snap, complete: true }));
  assert.throws(() => reconcileSearch(previous, { ...snap, source: 'nvidia' }));
});

test('new records get Tracker tags from distinct role, sector, country, stage and programme facts', () => {
  const url =
    'https://jobs.smartrecruiters.com/AbbVie/744000000001234-software-engineering-intern';
  const name = 'Software Engineering Intern';
  const obs = {
    posting: {
      id: '744000000001234',
      sourceUrl: url,
      title: name,
      location: 'Boston, us',
    },
    firstSeen: daysAgo(0),
    lastSeen: daysAgo(0),
    history: [],
    status: 'pending verification',
  };
  const detail = {
    id: obs.posting.id,
    name,
    postingUrl: url,
    applyUrl: url + '?oga=true',
    company: { identifier: 'AbbVie' },
    location: { country: 'us' },
    language: { code: 'en' },
    visibility: 'PUBLIC',
    active: true,
    defaultJobAd: true,
    jobAd: {
      sections: {
        qualifications: {
          text: 'Currently pursuing a Bachelor’s or Master’s degree in computer science.',
        },
        jobDescription: {
          text: 'Design and test software for clinical trials.',
        },
      },
    },
  };
  const classify = () =>
    classifyDetail('abbvie', obs, detail, daysAgo(0), { allStages: true });
  const { row, copy } = classify();
  const { record } = sourceCandidate('abbvie', row, copy, now);
  assert.equal(record.deadline, undefined);
  for (const tag of [
    'Computer Science',
    'Technology & AI',
    'Pharmaceuticals',
    'Undergraduate',
    'Master’s / Postgraduate',
    'United States',
    'Internship',
  ])
    assert(record.tags.includes(tag), tag);
  detail.jobAd.sections.jobDescription.text +=
    ' This evergreen job post is for upcoming opportunities.';
  assert.throws(classify, /future intake/);
  detail.jobAd.sections.qualifications.text =
    'Sixth form or high school applicants.';
  assert.throws(classify, /school/);
});
test('an unsupported HEAD retries once with GET, access blocks stay blocked', async (t) => {
  const posting = { applicationUrl: 'https://example.org/vacancy/1' };
  let blocked = false;
  const methods = [];
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    methods.push(options.method ?? 'GET');
    return new Response(null, {
      status: blocked ? 403 : options.method === 'HEAD' ? 405 : 200,
    });
  });
  await verifyApplicationRoute('physicsx-internships', posting, {});
  blocked = true;
  await assert.rejects(
    verifyApplicationRoute('physicsx-internships', posting, {}),
    /application check/,
  );
  assert.deepEqual(methods, ['HEAD', 'GET', 'HEAD']);
});

test('a preferred postgraduate qualification does not create a second entry route', () => {
  const url = 'https://example.org/job/1';
  const obs = {
    posting: {
      id: 'job',
      title: 'Data Science Intern',
      sourceUrl: url,
      location: 'Boston, USA',
      triage: { countries: ['US'] },
    },
    firstSeen: daysAgo(0),
    lastSeen: daysAgo(0),
    history: [],
    status: 'pending verification',
  };
  const detail = {
    inline: {
      descriptionPlain:
        'Design and test data models. Required: Currently studying for a bachelor’s degree in statistics. Preferred: Currently working towards a master’s in statistics.',
    },
  };
  const { row } = classifyDetail('sharkninja', obs, detail, daysAgo(0), {
    allStages: true,
  });
  assert.deepEqual(row.eligibilityReview.educationStages, ['Undergraduate']);
});

test('unconnected legacy pages are rechecked, blocked pages are respected and a reachable page never auto-verifies', async () => {
  const { checkCurated } =
    await import('../scripts/opportunities/curated-rechecks.mjs');
  const db = await database();
  try {
    for (const sql of [
      'stemtrack-source-pilot',
      'stemtrack-source-availability',
      'stemtrack-rechecks',
    ])
      await db.exec(
        await readFile(
          new URL('../supabase/' + sql + '.sql', import.meta.url),
          'utf8',
        ),
      );
    const calls = [];
    const fetcher = async (url, options) => {
      calls.push(url);
      if (url.endsWith('robots.txt'))
        return new Response(
          'User-agent: *\nDisallow: ' +
            (url.includes('basf.jobs') ? '/' : '/admin/'),
        );
      assert.equal(options.method, 'HEAD');
      return new Response(null, { status: 200 });
    };
    const previous = await publicSnapshot(db);
    const first = await checkCurated(db, fetcher, new Date(daysAgo(1)));
    assert(
      first.checked > 0 &&
        first.reachable > 0 &&
        first.reachable < first.checked,
    );
    assert(
      !calls.some(
        (url) => url.includes('basf.jobs') && !url.endsWith('/robots.txt'),
      ),
    );
    assert.deepEqual(await publicSnapshot(db), previous);
    await checkCurated(db, fetcher, now);
    const warned = (await publicSnapshot(db)).filter(
      (x) => x.sourceAvailability === 'warning',
    );
    assert.equal(warned.length, first.checked);
    for (const role of warned)
      assert.equal(
        role.lastVerified,
        previous.find((x) => x.id === role.id).lastVerified,
      );
  } finally {
    await db.close();
  }
});
