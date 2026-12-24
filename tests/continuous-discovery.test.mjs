import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  allowedPageFetcher,
  discoverySeeds,
  discoverySummary,
  scanLeads,
} from '../scripts/opportunities/discovery-scan.mjs';
import { recruitmentLinks } from '../scripts/opportunities/discover-boards.mjs';
import {
  greenhouseOfficeCodes,
  leverTriage,
  collectSource,
} from '../scripts/opportunities/source-pilot.ts';
import { classifyDetail } from '../scripts/opportunities/smart-detail-review.mjs';
import { smartDetailReader } from '../scripts/opportunities/collect-smart-details.mjs';
import { verifyApplicationRoute } from '../scripts/opportunities/application-route.mjs';
import {
  reviewedRecheck,
  reviewedText,
} from '../scripts/opportunities/reviewed-recheck.mjs';
import { editorialExclusion } from '../lib/opportunities/editorial-exclusions.ts';
import { verificationOutcomes } from '../scripts/opportunities/rechecks.mjs';

const at = '2026-12-22T09:00:00Z';
const fixture = (company_name, title, description = '') => ({
  company_name,
  title,
  description,
  url: 'https://unknown.invalid/apply',
});
test('cross-channel leads favour neglected disciplines without creating vacancies or trusting external URLs', async () => {
  const calls = [];
  const result = await scanLeads(
    async (url) => {
      calls.push(url);
      const uk = url.includes('.co.uk/');
      return Response.json({
        data: uk
          ? [
              fixture('Machine Co', 'Mechanical Engineering Intern'),
              fixture('Reagents Ltd', 'Laboratory Research Intern'),
              fixture('Palantir Technologies', 'AI Research Intern'),
              fixture('Risk Bank', 'Software Engineer Intern'),
              fixture(
                'BetCo',
                'Software Engineer Intern',
                'Build gambling platforms',
              ),
              fixture('Figma', 'Software Engineer Intern'),
              fixture(
                'Broken\n[Run](https://unsafe.invalid)',
                'Physics intern',
              ),
              fixture('Example Group', 'Senior Software Engineer'),
            ]
          : [
              fixture('Reagents', 'Laboratory Research Intern'),
              fixture('Sonne GmbH', 'Werkstudent Solarenergie'),
              fixture('Biochemie', 'Praktikant Labor'),
            ],
      });
    },
    async () => {},
  );
  assert.equal(calls.length, 2);
  assert.equal(result.reports[0].connected, 1);
  assert.equal(result.reports[0].excluded, 3);
  assert.equal(result.reports[1].duplicates, 1);
  assert.equal(result.queue.length, 4);
  assert.equal(result.queue.at(-1).employer, 'Machine Co');
  assert.ok(
    result.queue.every((item) => !('url' in item) && !('description' in item)),
  );
  const summary = discoverySummary({
    ...result,
    boards: [],
    employersChecked: 0,
  });
  assert.doesNotMatch(
    summary,
    /invalid|Palantir|Risk Bank|BetCo|Laboratory Research Intern/,
  );
  assert.match(summary, /Arbeitnow/);
});
test('an untrusted next URL and a blocked channel cannot trigger a crawl or certify a complete scan', async () => {
  const calls = [];
  const result = await scanLeads(async (url) => {
    calls.push(url);
    if (url.includes('.com/')) return new Response(null, { status: 403 });
    return Response.json({
      data: [fixture('Example', 'Energy Analyst Intern')],
      links: { next: 'https://wrong.invalid/api/job-board-api?page=2' },
    });
  });
  assert.equal(calls.length, 2);
  assert.ok(result.reports.every((r) => r.failure));
  assert.equal(result.queue.length, 1);
});
test('new leads cannot select an arbitrary host and a careers disallow wins', async () => {
  const seeds = discoverySeeds([{ employer: 'unsafe.invalid' }], new Date(at));
  assert.ok(!seeds.some((s) => s.homepage.includes('unsafe.invalid')));
  const page = 'https://example.org/jobs';
  const calls = [];
  const checked = allowedPageFetcher([{ homepage: page }], async (url) => {
    calls.push(url);
    return new Response('User-agent: *\nDisallow: /jobs');
  });
  await assert.rejects(checked('https://other.invalid/jobs'), /unapproved/);
  await assert.rejects(checked(page), /policy/);
  assert.deepEqual(calls, ['https://example.org/robots.txt']);
  const boards = recruitmentLinks(
    '<a href="https://lab.wd3.myworkdayjobs.com/en-US/Students/job/1"><a href="https://lab.wd3.myworkdayjobs.com/External">',
  );
  assert.deepEqual(
    boards.map((b) => b.board),
    ['Students', 'External'],
  );
});
test('Lever supplies the location code but never overrides conflicting countries or assigns it to another city', () => {
  const check = (location, code) =>
    leverTriage('Software Engineer Intern', '', location, code).countries;
  assert.deepEqual(check('Devens, MA', 'US'), ['US']);
  assert.deepEqual(check('Vancouver, BC', 'CA'), ['CA']);
  assert.deepEqual(check('San Francisco, CA', null), []);
  assert.deepEqual(check('Cambridge, UK', 'US'), []);
  assert.deepEqual(check('London, UK', 'IN'), []);
  assert.deepEqual(check('London, UK; Tokyo', 'GB'), []);
  assert.deepEqual(
    greenhouseOfficeCodes('San Jose, CA • New York, NY', [
      { location: 'California' },
      { location: 'New York' },
    ]),
    ['US'],
  );
  assert.deepEqual(
    greenhouseOfficeCodes('San Jose, CA • Toronto', [
      { location: 'California' },
    ]),
    [],
  );
});
test('Lever qualification lists, preferences, policy evidence and dates are read together', async () => {
  const id = '41111111-1111-4111-8111-111111111111';
  const hostedUrl = 'https://jobs.lever.co/cfsenergy/' + id;
  const inline = {
    id,
    hostedUrl,
    applyUrl: hostedUrl + '/apply',
    text: 'Software Engineer Intern',
    country: 'US',
    categories: { location: 'Devens, MA' },
    descriptionPlain: 'Design and test software for scientists.',
    lists: [
      {
        text: 'Preferred qualifications',
        content: '<li>Currently pursuing a PhD.</li>',
      },
      {
        text: 'Requirements',
        content:
          '<li>Currently pursuing a bachelor’s degree in computer science.</li>',
      },
    ],
    additionalPlain: 'Application deadline: January 8, 2027',
  };
  const snap = await collectSource('commonwealth-fusion-systems', async () =>
    Response.json([inline]),
  );
  assert.ok(snap.complete);
  const posting = snap.postings[0];
  const inspect = () =>
    classifyDetail(
      'commonwealth-fusion-systems',
      {
        posting,
        status: 'pending verification',
        history: [],
        lastSeen: at,
        firstSeen: at,
      },
      { inline },
      at,
      { allStages: true },
    ).row.eligibilityReview;
  const review = inspect();
  assert.deepEqual(review.educationStages, ['Undergraduate']);
  assert.equal(review.deadline, '2027-01-08');
  inline.lists[0].content = 'Build military missile systems';
  assert.throws(inspect, /excluded|policy/);
  inline.lists[0].content = 'Currently pursuing a PhD';
  inline.additionalPlain = 'Applications close on 1 January 2026';
  assert.throws(inspect, /closed deadline/);
});
test('blocked forms stop subsequent detail traffic on one board, preserve inventory and grant no verification', async () => {
  let calls = 0;
  const metrics = { detailRetrieved: 0 };
  const health = {};
  const read = smartDetailReader(
    'Lab',
    async () => {},
    metrics,
    async () => {
      calls++;
      return Response.json({ id: '123' });
    },
  );
  await read('123', health);
  health.paused = true;
  await assert.rejects(read('124', health), /paused/);
  assert.equal(calls, 1);
  assert.deepEqual(metrics, { detailRetrieved: 1, blockedDetailsDeferred: 1 });
  const checks = verificationOutcomes(
    [
      {
        record: {
          id: 'saved',
          sourceJobId: '124',
          sourcePlatform: 'smartrecruiters-lab',
        },
      },
    ],
    {},
    new Map(),
    at,
  );
  assert.equal(checks.saved.status, 'unconfirmed');
  const denied = {};
  const retry = smartDetailReader(
    'Lab',
    async () => {},
    metrics,
    async () => new Response(null, { status: 429 }),
  );
  await assert.rejects(retry('125', denied), /unavailable/);
  assert.equal(denied.paused, true);
});
test('only the exact canonical Greenhouse redirect can prove the same vacancy has an application', async (t) => {
  const posting = {
    id: '12123',
    applicationUrl:
      'https://boards.greenhouse.io/figma/jobs/12123?gh_jid=12123',
  };
  let location =
    'https://job-boards.greenhouse.io/figma/jobs/12123?gh_jid=12123';
  let gets = 0;
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    if (opts.method === 'HEAD')
      return new Response(null, { status: 302, headers: { location } });
    gets++;
    return new Response('<form id="application-form" data-id="12123"></form>');
  });
  assert.equal(
    await verifyApplicationRoute('figma', posting, {}),
    'application form',
  );
  for (const bad of [
    'https://job-boards.greenhouse.io/figma/jobs/99',
    'https://job-boards.greenhouse.io/other/jobs/12123',
    'https://wrong.invalid/figma/jobs/12123',
    'https://job-boards.greenhouse.io/figma/jobs/12123?gh_jid=88',
  ]) {
    location = bad;
    await assert.rejects(
      verifyApplicationRoute('figma', posting, {}),
      /application route/,
    );
  }
  assert.equal(gets, 1);
});
test('a curated role retains its exact eligibility and city only on unchanged evidence', () => {
  const sourceUrl = 'https://boards.greenhouse.io/figma/jobs/123';
  const job = {
    content:
      '<p>Research software. Currently pursuing a degree in computer science.</p>',
  };
  const applicationUrl = sourceUrl + '#application-form';
  const evidence = {
    sourceUrl,
    applicationUrl,
    applicationsOpen: true,
    policyClear: true,
    earlyCareerFit: 'Degree',
    stemFit: 'Software',
    sourceContentSha256: createHash('sha256')
      .update(reviewedText('greenhouse', job))
      .digest('hex'),
  };
  const posting = {
    id: '123',
    title: 'Research Intern',
    sourceUrl,
    location: 'New York, NY',
    triage: { countries: [] },
  };
  const record = {
    title: posting.title,
    sourcePlatform: 'greenhouse-figma',
    companyId: 'figma',
    sourceJobId: '123',
    verified: true,
    publish: true,
    reviewStatus: 'Approved',
    locationDetails: [{ country: 'United States', city: 'New York' }],
    locationDisplayText: 'New York, NY, USA',
    educationStages: ['Undergraduate'],
    opportunityType: 'Internship',
    eligibilityNotes: ['Degree'],
    sourceUrl,
    applicationUrl,
    internalNotes: 'Agent batch fixture: ' + JSON.stringify(evidence),
  };
  const check = () =>
    reviewedRecheck(
      'figma',
      record,
      { posting, status: 'pending verification' },
      job,
      at,
    );
  assert.deepEqual(check().eligibilityReview.educationStages, [
    'Undergraduate',
  ]);
  posting.location = 'London, UK';
  assert.equal(check(), null);
  posting.location = 'New York, NY';
  job.content += ' changed qualification';
  assert.equal(check(), null);
});
test('editorial screening covers defence employers as well as individual roles', () => {
  for (const companyName of [
    'Palantir',
    'Anduril Industries',
    'BAE Systems',
    'Example Defence',
  ])
    assert.equal(
      editorialExclusion({ companyName, title: 'Data science intern' }),
      'excluded-activity',
    );
});

test('a drifting board must reconcile from page zero and cannot merge results from two snapshots', async () => {
  const offsets = [];
  const rows = Array.from({ length: 100 }, (_, i) => ({
    id: String(i + 10),
    name: 'Scientist',
    location: { country: 'US' },
  }));
  const result = await collectSource('abbvie', async (url) => {
    const offset = Number(new URL(url).searchParams.get('offset'));
    offsets.push(offset);
    if (offsets.length === 1)
      return Response.json({ offset, totalFound: 101, content: rows });
    if (offsets.length === 2)
      return Response.json({ offset, totalFound: 100, content: [] });
    return Response.json({ offset, totalFound: 1, content: [rows[1]] });
  });
  assert.deepEqual(offsets, [0, 100, 0]);
  assert.equal(result.complete, true);
  assert.deepEqual(
    result.postings.map((p) => p.id),
    ['11'],
  );
});
test('hosted discovery leaves denied UK endpoint paused and never follows a tenant from a lead', async () => {
  const urls = [];
  const report = await scanLeads(
    async (url) => {
      urls.push(url);
      return Response.json({
        data: [
          fixture(
            'Example Pharma',
            'Clinical Research Intern',
            '<a href="https://jobs.lever.co/example-lab/123">apply</a>',
          ),
        ],
      });
    },
    async () => {},
    { githubRunner: true },
  );
  assert.deepEqual(urls, ['https://www.arbeitnow.com/api/job-board-api']);
  assert.match(report.reports[0].skipped, /403/);
  assert.deepEqual(report.queue[0].boardHints, ['lever/example-lab']);
});

test('role requirements narrow the broad internship programme even when the general description comes first', () => {
  const sourceUrl =
    'https://jobs.lever.co/cfsenergy/11111111-1234-1234-1234-123456789012';
  const posting = {
    id: sourceUrl.split('/').at(-1),
    title: 'Systems Engineer Intern',
    location: 'Devens, MA',
    sourceUrl,
    applicationUrl: sourceUrl + '/apply',
    triage: { countries: ['US'] },
  };
  const check = (content) =>
    classifyDetail(
      'commonwealth-fusion-systems',
      {
        posting,
        status: 'pending verification',
        firstSeen: at,
        lastSeen: at,
        history: [],
      },
      {
        inline: {
          descriptionPlain: 'Design and test an engineering system.',
          lists: [
            {
              text: 'Program Details:',
              content:
                'Opportunities available for currently enrolled college students in all levels of schooling from bachelor’s degree to PhD',
            },
            { text: 'What we’re looking for:', content },
          ],
        },
      },
      at,
      { allStages: true },
    ).row.eligibilityReview;
  const masters = check(
    '<li>Master student enrolled in a System Engineering program</li>',
  );
  assert.deepEqual(masters.educationStages, ['Master’s / Postgraduate']);
  assert.doesNotMatch(masters.requiredQualifications, /bachelor/);
  assert.deepEqual(
    check('Pursuing a Bachelor’s or Master’s Degree in Engineering')
      .educationStages,
    ['Undergraduate', 'Master’s / Postgraduate'],
  );
  assert.deepEqual(check('Pursuing a degree in engineering').educationStages, [
    'Undergraduate',
    'Master’s / Postgraduate',
    'PhD / Doctoral',
  ]);
});
import { currentStudyStages } from '../scripts/opportunities/eligibility-evidence.mjs';
test('an explicit invitation to apply includes the stated student levels but working alongside students does not', () => {
  assert.deepEqual(
    currentStudyStages(
      'You are – a PhD student in physical chemistry. Exceptional MS or advanced undergraduate students with research experience are also encouraged to apply.',
    ),
    ['Undergraduate', 'Master’s / Postgraduate', 'PhD / Doctoral'],
  );
  assert.deepEqual(
    currentStudyStages(
      'Work with PhD students on the team. A completed PhD is required.',
    ),
    [],
  );
});

import { personioSignals } from '../scripts/opportunities/discovery-scan.mjs';
import { greenhouseTriage } from '../scripts/opportunities/source-pilot.ts';
test('Personio accepts only matching tenant links and internship or working-student contracts as signals', () => {
  const vacancy = (id, kind, title) =>
    '<position><id>' +
    id +
    '</id><name>' +
    title +
    '</name><jobDescriptions><name>Research intern</name></jobDescriptions><employmentType>' +
    kind +
    '</employmentType><applyUrl>https://solar.jobs.personio.de/job/' +
    id +
    '</applyUrl></position>';
  const xml =
    '<workzag-jobs>' +
    vacancy(1, 'working_student', 'Werkstudent Energie') +
    vacancy(2, 'permanent', 'AI Intern Manager') +
    vacancy(3, 'intern', 'Banking AI Intern') +
    '</workzag-jobs>';
  assert.deepEqual(personioSignals(xml, 'solar'), {
    raw: 3,
    students: 2,
    shortlist: 1,
    categories: { sustainability: 1 },
  });
  for (const bad of [
    xml.replace('solar.jobs', 'other.jobs'),
    xml.replace('/job/2', '/job/3'),
    xml.replace('</position>', ''),
    xml.replace('<id>2', '<id>1'),
    '<!DOCTYPE jobs>' + xml,
  ])
    assert.throws(() => personioSignals(bad, 'solar'));
});
test('Greenhouse keeps both explicit countries across bullet separators and holds partial coverage', () => {
  const locate = (name) =>
    greenhouseTriage({ title: 'Research Intern', location: { name } })
      .countries;
  assert.deepEqual(locate('London, UK • Toronto, Canada'), ['GB', 'CA']);
  assert.deepEqual(locate('London, UK • Somewhere'), []);
});

test('student board watch ranks actual roles and excludes connected and incomplete boards', async () => {
  const { boardLeads, classifyLead } =
    await import('../scripts/opportunities/board-watch.mjs');
  const { sources } =
    await import('../scripts/opportunities/employer-sources.ts');
  const all = boardLeads(new Date(at), true);
  assert.ok(all.length > 0 && boardLeads(new Date(at)).length <= 10);
  for (const { board, provider } of all) {
    assert.ok(
      !Object.values(sources).some(
        (s) => s.board === board && s.provider === provider,
      ),
    );
  }
  assert.deepEqual(classifyLead({ complete: false }), { state: 'incomplete' });
  const postings = [
    'Computational Chemistry Intern',
    'Graduate Mechanical Engineer',
    'Trading Intern',
    'Staff Chemist',
  ].map((title) => ({ title, triage: { countries: ['GB'] } }));
  const r = classifyLead({ complete: true, postings });
  assert.equal(r.focus, 1);
  assert.equal(r.located, 2);
});

test('academic stages need a real applicant requirement, never a colleague or completed degree', async () => {
  const { currentStudyStages } =
    await import('../scripts/opportunities/eligibility-evidence.mjs');
  const req = (text) => currentStudyStages(text, { requirementList: true });
  assert.deepEqual(req('Ph.D. or M.S. student in relevant fields'), [
    'Master’s / Postgraduate',
    'PhD / Doctoral',
  ]);
  assert.deepEqual(req('Current Ph.D. student in computational chemistry'), [
    'PhD / Doctoral',
  ]);
  assert.deepEqual(req('Ph.D. candidate working in computer vision'), [
    'PhD / Doctoral',
  ]);
  for (const text of [
    'PhD student mentoring experience',
    'Collaborate with PhD students',
    'Completed doctorate required',
    'Ph.D. awarded by start date',
  ])
    assert.deepEqual(req(text), []);
  assert.deepEqual(currentStudyStages('PhD student in the team'), []);
});

test('science roles have a filterable function without rebranding infrastructure engineering', async () => {
  const { opportunityRoleCategory } =
    await import('../lib/opportunities/role-category.ts');
  for (const [title, category] of Object.entries({
    'Computational Chemistry Intern': 'research',
    'Aquatic Ecologist Graduate': 'sustainability',
    'Data Science Intern': 'technology',
    'Pro-Insulin Biochemist': 'research',
    'Structural Engineer': 'engineering',
    'Software Engineer at a biotech': 'technology',
  })) {
    assert.equal(opportunityRoleCategory({ title, summary: '' }), category);
  }
});

test('verified office locations resolve abbreviations without inheriting a headquarters country', () => {
  const vacancy = {
    title: 'Research Associate Intern',
    location: { name: 'Menlo Park, CA' },
    offices: [{ location: 'Menlo Park, California, United States' }],
  };
  assert.deepEqual(greenhouseTriage(vacancy).countries, ['US']);
  assert.deepEqual(
    greenhouseTriage({
      ...vacancy,
      offices: [{ location: 'San Francisco, California, United States' }],
    }).countries,
    [],
  );
  const houston = {
    title: 'Environmental Intern',
    location: { name: 'Houston, TX' },
    offices: [{ location: 'Houston, TX' }],
  };
  assert.deepEqual(greenhouseTriage(houston, 'other').countries, []);
  assert.deepEqual(
    greenhouseTriage(houston, 'langanengineeringandenvironmentalservicesllc')
      .countries,
    ['US'],
  );
  assert.deepEqual(
    greenhouseTriage(
      { ...houston, location: { name: 'Houston, TX; Toronto' } },
      'langanengineeringandenvironmentalservicesllc',
    ).countries,
    [],
  );
});

test('keep general engineering separate from environmental intake and avoid place-name research labels', async () => {
  const { inIntakeScope } =
    await import('../scripts/opportunities/collect-smart-details.mjs');
  const { opportunityRoleCategory } =
    await import('../lib/opportunities/role-category.ts');
  assert.equal(
    inIntakeScope('langan-environmental', 'Civil Engineering Intern'),
    false,
  );
  assert.equal(
    inIntakeScope(
      'langan-environmental',
      'Intern/Co-op - Environmental (Summer 2027)',
    ),
    true,
  );
  assert.equal(
    inIntakeScope(
      'veeva-consulting',
      'Associate Business Consultant - Entry-Level Life Sciences Consulting',
    ),
    false,
  );
  assert.equal(
    inIntakeScope('veeva-consulting', 'Senior Life Sciences Consultant'),
    false,
  );
  assert.equal(
    inIntakeScope(
      'veeva-consulting',
      'Associate Consultant - Entry-Level Clinical Data Technology Consulting',
    ),
    true,
  );
  for (const [title, category] of Object.entries({
    'Hardware Thermal Simulation Engineering Intern at UIUC Research Park':
      'engineering',
    'Data Intern': 'technology',
    'Formulation Development Co-Op': 'health',
    'Intern/Co-op - Environmental (Summer 2027)': 'sustainability',
    'Environmental Intern / Trainee - Summer 2027': 'sustainability',
    'Associate Consultant - Entry-Level Clinical Data Technology Consulting':
      'consulting',
    'Environmental Engineering Intern': 'engineering',
  }))
    assert.equal(
      opportunityRoleCategory({ title, summary: '' }),
      category,
      title,
    );
});

test('database intake limits apply to new growth and disregard restarted counters', async () => {
  const { intakePressure, spillDelta } =
    await import('../scripts/opportunities/scan-efficiency.mjs');
  const start = { size: 82000000, reset: 'a', temp: 10000000000 };
  assert.equal(intakePressure(start, start, 5000000), null);
  assert.equal(intakePressure(start, start, 20000000), 'result volume');
  assert.equal(
    intakePressure({ ...start, size: 350000000 }, start, 5000),
    'database size',
  );
  assert.equal(
    intakePressure(start, { ...start, temp: start.temp + 64000000 }, 5000),
    'temporary writes',
  );
  assert.equal(spillDelta(start, { ...start, temp: 0 }), null);
  assert.equal(spillDelta(start, { ...start, reset: 'b' }), null);
  assert.equal(spillDelta(null, null), null);
  assert.equal(spillDelta(start, start), 0);
});

test('a generic landing page or unrelated Veeva requisition cannot verify a consulting application', async () => {
  const keep = globalThis.fetch;
  const id = 'abcdabcd-1234-1234-1234-123456789012';
  const posting = {
    id,
    applicationUrl: 'https://jobs.lever.co/veeva/' + id + '/apply',
  };
  const check = (p) => verifyApplicationRoute('veeva-consulting', p, {});
  try {
    globalThis.fetch = async () => new Response('No current openings');
    await assert.rejects(check(posting), /form missing/);
    globalThis.fetch = async () =>
      new Response('<form id="application-form"><input name="email"></form>');
    assert.equal(await check(posting), 'application form');
    await assert.rejects(
      check({ ...posting, id: 'unrelated' }),
      /application route/,
    );
  } finally {
    globalThis.fetch = keep;
  }
});
