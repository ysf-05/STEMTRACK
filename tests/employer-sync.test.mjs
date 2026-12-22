import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  collectSource,
  confirmMissingPostings,
} from '../scripts/opportunities/source-pilot.ts';
import {
  bindSourceSql,
  writeSourceSql,
} from '../scripts/opportunities/source-pilot-store.ts';
import { triagePosting } from '../scripts/opportunities/source-triage.ts';
import { prepareSourceRefresh } from '../scripts/opportunities/source-refresh.ts';
import { prepareSourcePromotion } from '../scripts/opportunities/source-promotion.ts';
import { createOpportunityRepository } from '../lib/opportunities/repository.ts';
import { assertPublicSnapshot } from '../lib/opportunities/record-contract.ts';
import {
  asRole,
  database,
  publicSnapshot,
  review,
  upsert,
} from './supabase-support.mjs';

const id = 'c3b81a47-f391-4eee-867e-158abeef2345';
const ashby = `https://jobs.ashbyhq.com/cuspai/${id}`;
const lever = `https://jobs.lever.co/mytos/${id}`;

test('a reviewed source promotes and binds atomically without a fabricated deadline', async () => {
  const db = await database();
  try {
    for (const file of ['stemtrack-source-pilot.sql', 'stemtrack-source-availability.sql']) {
      await db.exec(await readFile(new URL('../supabase/' + file, import.meta.url), 'utf8'));
    }
    const now = new Date();
    const timestamp = now.toISOString();
    const row = {
      posting: { id, title: 'Computational Chemistry Intern', sourceUrl: ashby, applicationUrl: ashby + '/application', location: 'Cambridge, UK' },
      status: 'active', firstSeen: timestamp, lastSeen: timestamp, revision: 'a'.repeat(64), history: [],
      eligibilityReview: {
        verifiedAt: timestamp, sourceUrl: ashby, applicationUrl: ashby + '/application',
        countries: ['GB'], educationStages: ['Master’s / Postgraduate'],
        programmeType: 'Internship', applicationsOpen: true, policyClear: true,
        requiredQualifications: 'Students currently studying a relevant masters degree.',
      },
    };
    await db.exec(writeSourceSql('cuspai', 0, { lastSuccess: timestamp, lastRun: timestamp, observations: [row] }));
    const rows = (await db.query('select record, public_record, position from private.opportunity_reviews')).rows;
    const catalogue = { projectId: 'fnadzysokkdvolnrnzbo', capturedAt: timestamp, rows };
    const copy = {
      summary: 'Build materials simulation tools with the computational chemistry team.',
      description: 'Contribute models and simulation benchmarks for materials research.',
      industries: ['Advanced Materials'], stemFields: ['Chemistry'],
      policyReason: 'Reviewed actual duties and the standalone materials research listing.',
      applicationEvidence: 'Verified the precise listed job and its matching application route.',
    };
    const rehearsal = prepareSourcePromotion(catalogue, 'cuspai', row, copy, false, now);
    await db.exec(rehearsal.sql);
    assert(!(await publicSnapshot(db)).some(record => record.id === rehearsal.id));
    const publish = prepareSourcePromotion(catalogue, 'cuspai', row, copy, true, now);
    await db.exec(publish.sql);
    const record = (await publicSnapshot(db)).find(record => record.id === publish.id);
    assert.equal(record.deadlineType, 'Not stated');
    assert(!('deadline' in record));
    assert.equal((await db.query('select posting_id from private.opportunity_source_links where opportunity_id = $1', [publish.id])).rows[0].posting_id, id);
    const previous = (await db.query('select record from private.opportunity_reviews where id=$1',[publish.id])).rows[0].record;
    const observed = { ...previous, deadlineType: 'Fixed', deadline: '2027-04-18' };
    assert.equal(prepareSourceRefresh(previous, { ...observed, educationStages: ['Undergraduate'] }), null);
    const fresh = prepareSourceRefresh(previous, observed);
    await db.query('update private.opportunity_reviews set record=$1,public_record=$2 where id=$3', [fresh.record,fresh.public_record,publish.id]);
    const updated = (await publicSnapshot(db)).find(record => record.id === publish.id);
    assert.equal(updated.deadline, '2027-04-18');
    assert.equal(updated.slug, record.slug);
    await db.exec(writeSourceSql('cuspai', 2, { lastRun: timestamp, lastSuccess: timestamp, observations: [{...row,status:'closed'}] }));
    assert.equal((await publicSnapshot(db)).find(record => record.id === publish.id).sourceAvailability, 'closed');
    assert.equal(createOpportunityRepository(await publicSnapshot(db)).listCurrent().some(item=>item.id===publish.id),false);

  } finally {
    await db.close();
  }
});

test('public Lever and Ashby adapters retain stable IDs and listing-specific apply links', async () => {
  const a = await collectSource('cuspai', async () =>
    Response.json({
      jobs: [
        {
          title: 'Engineering Intern',
          jobUrl: ashby,
          applyUrl: ashby + '/application',
          location: 'Cambridge, UK',
          descriptionPlain: 'Current undergraduate engineering students',
          isListed: true,
        },
        { isListed: false },
      ],
    }),
  );
  assert(a.complete);
  assert.equal(a.postings.length, 1);
  assert.equal(a.postings[0].id, id);
  assert.equal(a.postings[0].triage.reason, 'priority-university-review');
  assert(!('deadline' in a.postings[0]));
  const l = await collectSource('mytos', async () =>
    Response.json([
      {
        id,
        text: 'Biology Intern',
        hostedUrl: lever,
        applyUrl: lever + '/apply',
        categories: { location: 'London, UK' },
        descriptionPlain: 'Bachelor’s students',
      },
    ]),
  );
  assert(l.complete);
  assert.equal(l.postings[0].applicationUrl, lever + '/apply');
  const wrong = await collectSource('mytos', async () =>
    Response.json([
      {
        id,
        text: 'Biology Intern',
        hostedUrl: lever,
        applyUrl: 'https://jobs.lever.co/unregistered/' + id,
        categories: {},
      },
    ]),
  );
  assert.equal(wrong.complete, false);
});

test('triage never infers location from the employer and gives all seven launch markets equal weight', () => {
  const score = (location) =>
    triagePosting(
      'Engineering intern',
      'Currently enrolled undergraduate',
      location,
    ).priority;
  for(const location of ['USA','Canada','UK','Germany','France','UAE','Saudi Arabia'])
    assert.equal(score(location),100);
  assert.equal(score('Remote'), 0);
  assert.equal(
    triagePosting('Weapons Systems Engineer Intern', '', 'UK').reason,
    'excluded-role',
  );
});

test('only a qualifying direct status closes a posting after repeated feed absence', async () => {
  const now = new Date().toISOString();
  const stale = {
    posting: {
      id: '123456',
      title: 'Intern',
      sourceUrl: 'https://job-boards.greenhouse.io/planetlabs/jobs/123456',
      location: 'USA',
    },
    status: 'stale',
    history: [],
    needsClosureCheck: true,
  };
  const state = { lastSuccess: now, observations: [stale] };
  for (const status of [200, 302, 403, 429, 500]) {
    assert.strictEqual(
      await confirmMissingPostings(
        state,
        'planet',
        async () => new Response(null, { status }),
      ),
      state,
    );
  }
  const gone = await confirmMissingPostings(
    state,
    'planet',
    async () => new Response(null, { status: 410 }),
  );
  assert.equal(gone.observations[0].status, 'closed');
  assert.strictEqual(
    await confirmMissingPostings(
      state,
      'cuspai',
      async () => new Response(null, { status: 404 }),
    ),
    state,
  );
});

test('linked records retain their identity and history through source availability changes', async () => {
  const db = await database();
  try {
    for (const file of [
      'stemtrack-source-pilot.sql',
      'stemtrack-source-availability.sql',
    ]) {
      await db.exec(
        await readFile(new URL('../supabase/' + file, import.meta.url), 'utf8'),
      );
    }
    assert.deepEqual(
      await publicSnapshot(db),
      (
        await db.query(
          'select jsonb_agg(payload order by position,id) as rows from public.opportunities',
        )
      ).rows[0].rows,
    );
    const record = structuredClone(
      review.find(
        (row) => row.publish && row.sourceJobId && row.applicationUrl,
      ),
    );
    record.sourceJobId = '123456';
    await upsert(db, record, 0);
    const now = new Date().toISOString();
    const posting = { id: '123456', sourceUrl: record.sourceUrl };
    const row = {
      posting,
      status: 'active',
      lastSeen: now,
      history: [{ at: now, revision: 'a', posting }],
      eligibilityReview: {
        verifiedAt: now,
        sourceUrl: record.sourceUrl,
        applicationUrl: record.applicationUrl,
      },
    };
    await db.exec(
      writeSourceSql('planet', 0, {
        lastSuccess: now,
        lastRun: now,
        observations: [row],
      }),
    );
    await db.exec(bindSourceSql('planet', '123456', record.id));
    await db.exec(
      writeSourceSql('planet', 2, {
        observations: [
          {
            ...row,
            status: 'closed',
            history: [],
            lifecycleDecision: { kind: 'explicit-closure', at: now },
          },
        ],
      }),
    );
    const result = await publicSnapshot(db);
    assertPublicSnapshot(result);
    const catalogue = createOpportunityRepository(result);
    assert.equal(
      catalogue.findPublicById(record.id).sourceAvailability,
      'closed',
    );
    assert(!catalogue.listCurrent().some((item) => item.id === record.id));
    assert.equal(
      (
        await db.query(
          "select count(*)::int as n from private.opportunity_source_audit where event_type = 'revision'",
        )
      ).rows[0].n,
      1,
    );
    await assert.rejects(
      asRole(db, 'anon', () =>
        db.exec(
          "update public.opportunity_source_availability set availability = 'active'",
        ),
      ),
      /permission denied/,
    );
  } finally {
    await db.close();
  }
});
