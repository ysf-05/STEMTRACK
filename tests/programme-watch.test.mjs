import test from 'node:test';
import assert from 'node:assert/strict';
import programmes from '../data/programme-watch.json' with { type: 'json' };
import {
  checkProgramme,
  interval,
  programmeSignal,
  publicChecks,
  readProgrammeWatch,
  tickProgrammeWatch,
  watchKey,
} from '../lib/opportunities/programme-monitor.ts';
import { permitsPath } from '../lib/opportunities/monitored-pages.ts';
import { classifyDetail } from '../scripts/opportunities/smart-detail-review.mjs';
import { ethicalReview } from '../scripts/opportunities/eligibility-evidence.mjs';

const at = Date.parse('2026-12-22T14:00:00Z');
const host = programmes.find((p) => p.id === 'nih');
const signal = (text) => programmeSignal(host, host.anchor + ' ' + text, at);

test('programme watch distinguishes future cycles, conflicting signals and old windows without inferring live jobs', () => {
  assert.equal(new Set(programmes.map((p) => p.id)).size, programmes.length);
  assert.deepEqual([...new Set(programmes.map((p) => p.country))].sort(), [
    'AE',
    'CA',
    'DE',
    'FR',
    'GB',
    'SA',
    'US',
  ]);
  assert.equal(new Set(programmes.map((p) => p.url)).size, programmes.length);
  assert.deepEqual(signal('Application deadline: January 26th, 2027'), {
    state: 'dates',
    at,
    deadline: '2027-01-26',
  });
  assert.deepEqual(signal('Applications open on 3 February 2028'), {
    state: 'upcoming',
    at,
    opens: '2028-02-03',
  });
  assert.equal(
    signal('Application deadline: February 31, 2027').state,
    'watch',
  );
  assert.equal(
    signal('Application deadline: January 28, 2027. Apply by March 1, 2027.')
      .state,
    'watch',
  );
  assert.equal(
    signal('Applications are now open. Applications closed.').state,
    'watch',
  );
  assert.equal(signal('Applications are now closed.').state, 'closed');
  assert.equal(
    signal('Application deadline: February 7, 2026').state,
    'closed',
  );
  assert.equal(signal('Applications are now open').state, 'announced');
  assert.equal(
    signal('<script>Applications are now open</script>').state,
    'watch',
  );
  assert.equal(
    programmeSignal(host, 'unrelated application deadline: January 1, 2027', at)
      .state,
    'unavailable',
  );
});

test('a programme check has no authority to publish feed content or revive old dates', async () => {
  const x = publicChecks(
    {
      nih: { state: 'dates', at, deadline: '2026-12-21', url: 'untrusted' },
      rhs: { state: 'upcoming', at, opens: '2026-12-22' },
      pasteur: {
        state: 'dates',
        at,
        deadline: '2027-01-26',
        content: 'untrusted',
      },
      stfc: { at: at - 73 * 3600000, state: 'announced' },
      tri: { at: at + 1, state: 'watch' },
      mitacs: { state: 'dates', at, deadline: '2027-02-30' },
      ai2: { at, state: 'live' },
      unregistered: { at, state: 'closed' },
    },
    at,
  );
  assert.deepEqual(x, {
    nih: { at, state: 'closed' },
    rhs: { at, state: 'watch' },
    pasteur: { at, state: 'dates', deadline: '2027-01-26' },
  });
  for (const status of [302, 403, 429, 503])
    assert.equal(
      (
        await checkProgramme(
          host,
          async () => new Response(null, { status }),
          at,
        )
      ).state,
      'unavailable',
    );
  assert.equal(
    permitsPath(
      'User-agent: *\nDisallow: /private/*/files$',
      '/private/a/files',
    ),
    false,
  );
  assert.equal(
    permitsPath('User-agent: *\nDisallow: /private/*/files$', '/students'),
    true,
  );
});

test('each scheduled tick reads a single approved page, respects robots and cannot overwrite a newer observation', async () => {
  let value = null,
    writes = 0;
  const store = {
    get: async (key) => {
      assert.equal(key, watchKey);
      return value;
    },
    put: async (key, data) => {
      assert.equal(key, watchKey);
      writes++;
      value = data;
    },
  };
  const time = Date.now() - 2 * interval;
  const p = programmes[Math.floor(time / interval) % programmes.length];
  let calls = 0;
  const read = async (url, options) => {
    assert.equal(options.redirect, 'manual');
    calls++;
    if (url.endsWith('/robots.txt'))
      return new Response('User-agent: *\nDisallow: /private');
    assert.equal(url, p.url);
    return new Response(p.anchor, { headers: { 'Content-Type': 'text/html' } });
  };
  await tickProgrammeWatch(store, time, read);
  assert.equal(calls, 2);
  await tickProgrammeWatch(store, time, read);
  assert.equal(writes, 1);
  assert.equal(
    (await readProgrammeWatch(store, Date.now()))[p.id].state,
    'watch',
  );
  let blocked = 0;
  const warn = console.warn;
  try {
    console.warn = () => {};
    await tickProgrammeWatch(store, time + interval, async (url) => {
      blocked++;
      assert.ok(url.endsWith('/robots.txt'));
      return new Response('User-agent: *\nDisallow: /');
    });
  } finally {
    console.warn = warn;
  }
  assert.equal(blocked, 1);
  assert.equal(Object.keys(JSON.parse(value)).length, 2);
  assert.equal(
    (await readProgrammeWatch(store, Date.now() + 74 * 3600000))[p.id],
    undefined,
  );
});

test('Ashby preserves distinct qualification bullets in long ads and separates neutral EEO copy from duties', () => {
  const title = 'Software Engineering Intern';
  const equal =
    'Equal opportunity regardless of age, military/veteran status or race.';
  const posting = {
    title,
    location: 'Vancouver, British Columbia',
    sourceUrl: 'https://jobs.ashbyhq.com/rivianvw.tech/example',
    triage: { countries: ['CA'] },
  };
  const check = (body) =>
    classifyDetail(
      'rivian-vw',
      { posting, status: 'pending verification' },
      { inline: { descriptionPlain: body } },
      new Date(at).toISOString(),
      { allStages: true },
    );
  const body = [
    'Design and test software for connected vehicles '.repeat(24),
    ' - Currently pursuing a Bachelor’s or Master’s degree in Computer Science',
    ' - Write reliable code and test applications with colleagues '.repeat(12),
    equal,
  ].join('\n');
  const result = check(body);
  assert.deepEqual(result.row.eligibilityReview.educationStages, [
    'Undergraduate',
    'Master’s / Postgraduate',
  ]);
  assert.match(result.row.eligibilityReview.requiredQualifications, /Computer Science/);
  assert.ok(result.row.eligibilityReview.requiredQualifications.length < 300);
  assert.throws(
    () => check(body + '\nDevelop software for military applications'),
    /review|excluded/,
  );
  assert.throws(
    () => check(body + '\nBuild interest-based lending systems'),
    /review|excluded|finance/,
  );
  assert.ok(ethicalReview('Military technology intern', equal, equal));
  assert.ok(ethicalReview(title, equal, equal, { companyName: 'Palantir' }));
});
