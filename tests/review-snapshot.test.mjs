import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { reviewSnapshotReader } from '../scripts/opportunities/review-snapshot.mjs';

test('sync transfers changed reviews only, including holds, reorders and removals', async () => {
  const db = new PGlite();
  try {
    await db.exec(`create schema private;
      create table private.opportunity_reviews(id text,record jsonb,public_record jsonb,position int);
      insert into private.opportunity_reviews values ('a','{"id":"a"}','{"title":"A"}',1),('b','{"id":"b"}',null,2);`);
    let bodies;
    const read = reviewSnapshotReader({
      async query(...args) {
        const response = await db.query(...args);
        bodies = response.rows.filter((r) => r.body).map((r) => r.id);
        return response;
      },
    });
    const first = await read();
    assert.deepEqual(bodies, ['a', 'b']);
    assert.deepEqual(await read(), first);
    assert.deepEqual(bodies, []);
    await db.exec(
      "update private.opportunity_reviews set public_record=null where id='a'",
    );
    assert.equal((await read())[0].public_record, null);
    assert.deepEqual(bodies, ['a']);
    await db.exec(`delete from private.opportunity_reviews where id='a';
    update private.opportunity_reviews set position=3 where id='b';
    insert into private.opportunity_reviews values ('c','{"id":"c"}',null,4)`);
    assert.deepEqual(
      (await read()).map((x) => x.position),
      [3, 4],
    );
    assert.deepEqual(bodies, ['b', 'c']);
  } finally {
    await db.close();
  }
});

import { triagePosting } from '../scripts/opportunities/source-triage.ts';
test('UK nations are explicit evidence and state abbreviations do not imply a country', () => {
  const countries = (location, codes = []) =>
    triagePosting('Engineering Intern', '', location, codes).countries;
  assert.deepEqual(countries('London, England'), ['GB']);
  assert.deepEqual(countries('London'), []);
  assert.deepEqual(countries('San Francisco, CA'), []);
  assert.deepEqual(countries('Toronto', ['CA']), ['CA']);
  assert.deepEqual(countries('Wilmington, DE, United States'), ['US']);
});

import { boardSnapshot } from '../scripts/opportunities/review-snapshot.mjs';

test('one consistent read per board covers unlinked jobs, excludes other boards and returns an empty baseline', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
    create schema private;
    create table private.opportunity_source_pilot(source_id text, state jsonb, version int);
    create table private.opportunity_reviews(id text,record jsonb,publishable boolean,source_platform text,source_job_id text);
    create table private.opportunity_source_links(opportunity_id text,posting_id text,source_id text);
    create table public.opportunity_source_availability(opportunity_id text,availability text);
    insert into private.opportunity_source_pilot values ('board','{"inventory":["x"]}',4);
    insert into private.opportunity_reviews values ('one','{}',true,'platform','x'),('other','{}',true,'platform','z'),('legacy','{}',true,'platform','y');
    insert into private.opportunity_source_links values ('one','x','board'),('other','z','different');
    insert into public.opportunity_source_availability values ('one','active');`);
    const first = await boardSnapshot(db, 'board', 'platform');
    assert.equal(first.saved.version, 4);
    assert.deepEqual(
      first.monitored.map((x) => x.id),
      ['legacy', 'one'],
    );
    assert.equal(first.monitored[1].availability, 'active');
    assert.deepEqual(await boardSnapshot(db, 'empty', 'empty'), {
      saved: null,
      monitored: [],
    });
  } finally {
    await db.close();
  }
});
