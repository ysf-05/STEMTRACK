import assert from 'node:assert/strict';
import test from 'node:test';
import {
  netNew,
  employerLinksBoard,
} from '../scripts/opportunities/local-additions.mjs';
import { verifyApplicationRoute } from '../scripts/opportunities/application-route.mjs';
import {
  collectWorkday,
  qualificationNotes,
  workdayLocation,
  workdaySites,
} from '../scripts/opportunities/workday-feed.ts';
import { sources } from '../scripts/opportunities/source-pilot.ts';

const site = { ...workdaySites.airbus };
const origin = `https://${site.host}.myworkdayjobs.com`;
const job = (id, values) => ({
  jobReqId: id,
  title: 'Engineering Internship',
  location: 'Hamburg',
  country: { descriptor: 'Germany' },
  externalUrl: `${origin}/Airbus/job/Hamburg/Engineering-Internship_${id}`,
  posted: true,
  canApply: true,
  jobDescription:
    '<p>Design parts.</p><li>Currently pursuing a Bachelor&#39;s degree in engineering</li>',
  startDate: '2026-12-01',
  ...values,
});

test('Workday collection keeps open launch-country student roles from the registered origin', async () => {
  const jobs = {
    '/job/a_JR1': job('JR1'),
    '/job/b_JR2': job('JR2', { canApply: false }),
    '/job/c_JR3': job('JR3', { country: { descriptor: 'Spain' } }),
    '/job/d_JR4': job('JR4', { externalUrl: 'https://evil.example/job/JR4' }),
  };
  const fetcher = async (url, options) => {
    if (options.method === 'POST')
      return Response.json({
        jobPostings: [
          ...Object.keys(jobs).map((externalPath) => ({
            externalPath,
            title: 'Engineering Internship',
          })),
          { externalPath: '/job/e_JR5', title: 'Finance Internship' },
          { externalPath: '/job/f_JR6', title: 'Senior Engineer' },
        ],
      });
    const detail = jobs[url.slice(url.indexOf('/job/'))];
    assert.ok(detail, 'finance and senior titles are never requested');
    return Response.json({ jobPostingInfo: detail });
  };
  const { snapshot, details } = await collectWorkday('airbus', fetcher, site);
  assert.deepEqual(
    snapshot.postings.map((row) => row.id),
    ['JR1'],
  );
  assert.equal(snapshot.scope, 'search');
  assert.equal(snapshot.complete, false);
  assert.equal(snapshot.additionsAvailable, true);
  assert.equal(snapshot.postings[0].location, 'Hamburg, Germany');
  assert.deepEqual(details.get('JR1').inline.qualificationNotes, [
    "Currently pursuing a Bachelor's degree in engineering",
  ]);
});

test('Workday sites stay outside the closure-monitoring registry', () => {
  for (const id of Object.keys(workdaySites))
    assert.equal(Object.hasOwn(sources, id), false, id);
});

test('locations and qualification excerpts stay readable', () => {
  assert.equal(
    workdayLocation('Germany, Munich', 'Germany'),
    'Munich, Germany',
  );
  assert.equal(
    workdayLocation('US, CA, Santa Clara', 'United States of America'),
    'CA, Santa Clara, United States',
  );
  assert.equal(workdayLocation('Dresden,DEU', 'Germany'), 'Dresden, Germany');
  assert.equal(qualificationNotes('<p>We build aircraft.</p>').length, 0);
});

test('net-new matching recognises one Workday requisition under different paths', () => {
  const item = (id, sourceUrl, title = 'Role') => ({
    id,
    slug: id,
    sourceUrl,
    title,
    companyName: 'Airbus',
    locationDisplayText: id,
    locationDetails: [{ country: 'Germany' }],
  });
  const current = [
    item(
      'a',
      origin + '/en-US/Airbus/job/Broughton/Role_JR10428411?locations=1',
    ),
  ];
  assert.equal(
    netNew(current, [
      item('b', origin + '/Airbus/job/Role_JR10428411-1', 'Other'),
    ]).length,
    0,
  );
  assert.equal(
    netNew(current, [item('c', origin + '/Airbus/job/Role_JR999', 'Other')])
      .length,
    1,
  );
});

test('a protected application form is accepted only by explicit opt-in', async (t) => {
  const uuid = '11111111-1111-1111-1111-111111111111';
  t.mock.method(globalThis, 'fetch', async (url, options) =>
    options.method === 'HEAD'
      ? new Response(null, {
          status: 302,
          headers: {
            location: `https://jobs.smartrecruiters.com/oneclick-ui/company/BoschGroup/publication/${uuid}`,
          },
        })
      : new Response('challenge', { status: 403 }),
  );
  const posting = {
    applicationUrl: 'https://jobs.smartrecruiters.com/BoschGroup/1-role',
  };
  await assert.rejects(
    verifyApplicationRoute('bosch', posting, { uuid }),
    /application check/,
  );
  assert.match(
    await verifyApplicationRoute(
      'bosch',
      posting,
      { uuid },
      { acceptProtectedForm: true },
    ),
    /browser challenge/,
  );
  await assert.rejects(
    verifyApplicationRoute(
      'bosch',
      posting,
      { uuid: 'different' },
      { acceptProtectedForm: true },
    ),
    /application check/,
  );
});

test('employer links must point to the exact approved tenant and site', () => {
  const anchor = (href) => '<a href="' + href + '">Openings</a>';
  assert.equal(
    employerLinksBoard(anchor(origin + '/en-US/Airbus'), site),
    true,
  );
  for (const url of [
    origin + '/Other',
    origin + '.example.org/Airbus',
    'https://example.org/?redirect=' + origin + '/Airbus',
  ])
    assert.equal(employerLinksBoard(anchor(url), site), false);
  assert.equal(employerLinksBoard('Access unavailable', site), false);
});

test('a throttled tenant stops before subsequent searches and detail requests', async () => {
  let calls = 0;
  const { snapshot } = await collectWorkday(
    'airbus',
    async () => {
      calls++;
      return new Response(null, {
        status: 429,
        headers: { 'Retry-After': '90' },
      });
    },
    site,
    [job('JR1').externalUrl],
  );
  assert.equal(calls, 1);
  assert.match(snapshot.error, /429/);
  assert.equal(snapshot.complete, false);
});

test('a tracked Workday vacancy is fetched even when it drops out of search and prefix collisions fail', async () => {
  const calls = [];
  const fetcher = async (url, options) => {
    if (options.method === 'POST') return Response.json({ jobPostings: [] });
    calls.push(url);
    return Response.json({ jobPostingInfo: job('JR1') });
  };
  const { snapshot } = await collectWorkday('airbus', fetcher, site, [
    job('JR10').externalUrl,
    job('JR1').externalUrl,
  ]);
  assert.equal(calls.length, 2);
  assert.equal(snapshot.postings.length, 1);
  const mismatch = await collectWorkday('airbus', fetcher, site, [
    job('JR10').externalUrl,
  ]);
  assert.equal(mismatch.snapshot.postings.length, 0);
});

test('a denied application pauses that board without treating any role as verified', async (t) => {
  let probes = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    probes++;
    return new Response(null, { status: 429 });
  });
  const posting = {
    applicationUrl: 'https://jobs.smartrecruiters.com/BoschGroup/1-role',
  };
  const boardHealth = {};
  await assert.rejects(
    verifyApplicationRoute('bosch', posting, {}, { boardHealth }),
    /application check/,
  );
  await assert.rejects(
    verifyApplicationRoute('bosch', posting, {}, { boardHealth }),
    /paused/,
  );
  assert.equal(probes, 1);
  await assert.rejects(
    verifyApplicationRoute('bosch', posting, {}, { boardHealth: {} }),
    /application check/,
  );
  assert.equal(probes, 2);
});
