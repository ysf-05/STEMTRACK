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
