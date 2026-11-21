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

test('Pinpoint uses an employer-confirmed domain and exact posting-specific form path', async () => {
  const root =
    'https://careers.sample.org/en/postings/e5781b87-a9cf-4d18-8aaf-437b0ca89999';
  const board = {
    provider: 'pinpoint',
    board: 'sample',
    employer: 'Sample STEM',
    homepage: 'https://sample.org/careers',
    market: 'GB',
    pinpointCareerOrigin: 'https://careers.sample.org',
  };
  const job = {
    id: '812',
    url: root,
    title: 'Software Engineering Graduate Programme',
    location: { name: 'Leeds', province: 'United Kingdom' },
    description: 'Develop software for renewable energy infrastructure.',
    skills_knowledge_expertise: 'You should have a degree in Computer Science.',
  };
  const collect = (value) =>
    collectSource(
      'sample',
      async (url) => {
        assert.equal(url, 'https://sample.pinpointhq.com/postings.json');
        return Response.json({ data: [value] });
      },
      board,
    );
  const selected = await collect(job);
  assert.equal(selected.complete, true);
  assert.deepEqual(selected.postings[0].triage.countries, ['GB']);
  assert.equal(selected.postings[0].applicationUrl, root + '/applications/new');
  assert.equal(
    (
      await collect({
        ...job,
        url: root.replace('careers.sample.org', 'untrusted.org'),
      })
    ).complete,
    false,
  );
  assert.equal(
    (await collect({ ...job, url: root + '/applications/new' })).complete,
    false,
  );
});

test('Teamtailor ownership uses the tenant even for a deep listing link', () => {
  const links = recruitmentLinks(
    '<a href="https://hollis.teamtailor.com/jobs/123-role">A</a><a href="https://hollis.teamtailor.com/#jobs">B</a>',
  );
  assert.deepEqual(
    links.map(({ provider, board }) => [provider, board]),
    [['teamtailor', 'hollis']],
  );
});
