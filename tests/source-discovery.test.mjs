import assert from 'node:assert/strict';
import test from 'node:test';
import {
  recruitmentLinks,
  discoverBoards,
} from '../scripts/opportunities/discover-boards.mjs';
import { collectSource } from '../scripts/opportunities/source-pilot.ts';
import { catalogueConnection } from '../scripts/opportunities/hosted-catalogue.mjs';

test('board discovery deduplicates real ATS links and rejects lookalike hosts or credentials', () => {
  const links = recruitmentLinks(`
    <a href="https://apply.workable.com/some-employer/j/42">First</a>
    <a href="https://apply.workable.com/some-employer/j/43">Duplicate</a>
    <a href="https://apply.workable.com.example.org/pretend">Lookalike</a>
    <a href="https://someone@jobs.ashbyhq.com/pretend">Credentials</a>
    <iframe src='https://jobs.lever.co/another-employer'></iframe>
  `);
  assert.deepEqual(
    links.map(({ provider, board }) => [provider, board]),
    [
      ['workable', 'some-employer'],
      ['lever', 'another-employer'],
    ],
  );
});
test('Workable verifies the employer and binds both links to the same published ID', async () => {
  const id = 'AABB001234';
  const root = 'https://apply.workable.com/j/' + id;
  const job = {
    shortcode: id,
    title: 'Electrical Engineering Intern',
    city: 'Cambridge',
    country: 'United Kingdom',
    url: root,
    application_url: root + '/apply',
    description: 'Currently pursuing an undergraduate engineering degree',
  };
  const board = {
    provider: 'workable',
    board: 'sample',
    employer: 'Sample STEM',
    homepage: 'https://sample.example/careers',
    market: 'GB',
  };
  const response = (job) => async () =>
    Response.json({ name: 'Sample STEM', jobs: [job] });
  const snapshot = await collectSource('sample', response(job), board);
  assert.equal(snapshot.complete, true);
  assert.deepEqual(snapshot.postings[0].triage.countries, ['GB']);
  assert.equal(snapshot.postings[0].applicationUrl, root + '/apply');
  assert.equal(
    (
      await collectSource(
        'sample',
        response({
          ...job,
          application_url: 'https://apply.workable.com/j/AABB001235/apply',
        }),
        board,
      )
    ).complete,
    false,
  );
  const evidence = await discoverBoards([board], async (url) =>
    typeof url === 'string' && url.includes('sample.example')
      ? new Response('<a href="https://apply.workable.com/sample">Jobs</a>', {
          headers: { 'content-type': 'text/html' },
        })
      : Response.json({ name: 'Sample STEM', jobs: [job] }),
  );
  assert.equal(evidence.queue[0].status, 'verify ownership and approve');
  assert.equal(evidence.queue[0].raw, 1);
});
test('hosted credentials are pinned to the selected environment and use verified TLS', () => {
  const staging =
    'postgresql://postgres:dummy@db.fnadzysokkdvolnrnzbo.supabase.co/postgres';
  assert.throws(
    () => catalogueConnection('production', staging),
    /does not match/,
  );
  assert.throws(
    () => catalogueConnection('staging', staging + '?options=anything'),
    /does not match/,
  );
  assert.equal(
    new URL(catalogueConnection('staging', staging).url).searchParams.get(
      'sslmode',
    ),
    'verify-full',
  );
});
