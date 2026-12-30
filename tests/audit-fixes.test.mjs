// Regression tests for the fuzz, UI and UX audit fixes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { opportunitiesV2 } from '../data/opportunities.ts';
import {
  filterOpportunities,
  filtersFromSearchParams,
  emptyOpportunityFilters,
  searchMatcher,
  withoutStaleYear,
} from '../lib/filters.ts';
import { groupSearch } from '../lib/search.ts';
import { isApiRequest } from '../lib/opportunities/response-policy.ts';
import { loadPreferences, PREFERENCES_KEY, sanitisePreferences } from '../lib/preferences.ts';
import {
  parseSavedItems,
  resolveSavedOpportunities,
  toggleSavedItem,
  unlistedSavedOpportunities,
  SAVED_ITEMS_KEY,
} from '../lib/saved.ts';
import { validRecord } from '../lib/signal.ts';

const parse = (query) => filtersFromSearchParams(new URLSearchParams(query));
const memory = (seed = {}) => {
  const data = new Map(Object.entries(seed));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
};

test('URL filters drop values outside their allowed lists', () => {
  for (const query of [
    'type=__proto__',
    'stage=bogus',
    'stage=PhD',
    'industry=bogus&function=bogus',
    'employer=%00',
    'q=%20%20',
    'type=constructor&industry=toString',
  ])
    assert.deepEqual(parse(query), emptyOpportunityFilters, query);
  const valid = parse(
    'type=Internship&stage=Undergraduate&industry=Aerospace&function=Consulting&employer=%20BASF%20&q=%20lab%20',
  );
  assert.equal(valid.opportunityType, 'Internship');
  assert.equal(valid.stage, 'Undergraduate');
  assert.equal(valid.industry, 'Aerospace');
  assert.equal(valid.careerFunction, 'Consulting');
  assert.equal(valid.employer, 'BASF');
  assert.equal(valid.keyword, 'lab');
  assert.equal(parse('q=' + 'a'.repeat(20000)).keyword.length, 200);
});

test('an undergraduate year never outlives a non-undergraduate stage', () => {
  assert.equal(parse('stage=PhD+%2F+Doctoral&year=Intermediate+year').year, '');
  assert.equal(parse('stage=Undergraduate&year=Final+year').year, 'Final year');
  assert.equal(parse('year=Final+year').year, 'Final year');
  assert.equal(withoutStaleYear('PhD / Doctoral', 'Final year'), '');
});

test('keyword search matches every word in any order and ignores punctuation', () => {
  const matches = searchMatcher('energy siemens');
  assert(matches('Siemens Energy graduate engineer'));
  assert(!matches('Siemens Mobility'));
  assert(searchMatcher('u.k.')('Newcastle, UK'));
  assert(searchMatcher('uk')('Based in the U.K.'));
  assert(searchMatcher('zurich')('Zürich, Switzerland'));
  assert(searchMatcher('   ')('anything'));
  const row = opportunitiesV2.find((item) => item.companyName.includes(' '));
  assert.ok(row);
  const reversed = row.companyName.split(' ').reverse().join(' ');
  const forward = filterOpportunities([row], { ...emptyOpportunityFilters, keyword: row.companyName }, new Date('2026-07-22'));
  const backward = filterOpportunities([row], { ...emptyOpportunityFilters, keyword: reversed }, new Date('2026-07-22'));
  assert.deepEqual(backward, forward);
});

test('global search finds guides and reordered words', () => {
  const insight = { slug: 'a', title: 'Choosing a lab placement', standfirst: 'How to compare offers', tags: ['Guide'] };
  const collections = { careers: [], companies: [], industries: [], insights: [insight], opportunities: [] };
  assert.equal(groupSearch('placement lab', collections).Insights.length, 1);
  assert.equal(groupSearch('p', collections).Insights.length, 0);
});

test('only page loads receive the HTML outage page', () => {
  const request = (path, accept) => {
    const url = new URL('https://stemtrack.org' + path);
    return isApiRequest(new Request(url, { headers: accept ? { Accept: accept } : {} }), url);
  };
  assert.equal(request('/api/arcade'), true);
  assert.equal(request('/api/arcade', 'text/html'), true);
  assert.equal(request('/opportunities', 'application/json'), true);
  assert.equal(request('/opportunities', 'text/html,application/xhtml+xml'), false);
  assert.equal(request('/opportunities'), false);
  const worker = readFileSync(new URL('../worker.ts', import.meta.url), 'utf8');
  assert.match(worker, /response\.status >= 500 && !isApiRequest\(request, url\)/);
});

test('malformed stored preferences are not a saved profile', () => {
  assert.equal(sanitisePreferences([]), null);
  for (const raw of ['[]', '{}', '{"stage":"x","fields":5}', '{"stage":["bogus"],"fields":["nope"]}'])
    assert.equal(loadPreferences(memory({ [PREFERENCES_KEY]: raw })), null, raw);
  const real = loadPreferences(memory({ [PREFERENCES_KEY]: '{"stage":["Undergraduate"],"fields":["Chemistry"]}' }));
  assert.deepEqual(real?.stage, ['Undergraduate']);
});

test('saved roles keep a name after they leave the catalogue, and undo restores position', () => {
  const storage = memory();
  const [first, second] = opportunitiesV2.filter((item) => item.recordKind === 'public');
  const snap = (item) => ({ title: item.title, companyName: item.companyName, slug: item.slug });
  toggleSavedItem('opportunity', first.id, storage, snap(first));
  toggleSavedItem('opportunity', 'gone-role', storage, { title: 'Withdrawn role', companyName: 'Acme', slug: 'gone' });
  toggleSavedItem('opportunity', second.id, storage, snap(second));
  let saved = parseSavedItems(storage.getItem(SAVED_ITEMS_KEY));
  assert.deepEqual(resolveSavedOpportunities(saved, opportunitiesV2).map((item) => item.id), [first.id, second.id]);
  assert.deepEqual(unlistedSavedOpportunities(saved, opportunitiesV2), [
    { id: 'gone-role', snapshot: { title: 'Withdrawn role', companyName: 'Acme', slug: 'gone' } },
  ]);
  // Every saved id is shown somewhere, so the header badge and My Track agree.
  assert.equal(
    resolveSavedOpportunities(saved, opportunitiesV2).length + unlistedSavedOpportunities(saved, opportunitiesV2).length,
    saved.opportunityIds.length,
  );
  toggleSavedItem('opportunity', first.id, storage);
  saved = parseSavedItems(storage.getItem(SAVED_ITEMS_KEY));
  assert.equal(saved.opportunitySnapshots?.[first.id], undefined);
  toggleSavedItem('opportunity', first.id, storage, snap(first), 0);
  saved = parseSavedItems(storage.getItem(SAVED_ITEMS_KEY));
  assert.deepEqual(saved.opportunityIds, [first.id, 'gone-role', second.id]);
  // Older saves and hostile snapshots are tolerated.
  const legacy = parseSavedItems('{"opportunityIds":["a","b"],"opportunitySnapshots":{"a":{"title":5},"__proto__":{"title":"x"},"b":{"title":"' + 'x'.repeat(500) + '"}}}');
  assert.deepEqual(Object.keys(legacy.opportunitySnapshots ?? {}), ['b']);
  assert.equal(legacy.opportunitySnapshots.b.title.length, 200);
  assert.deepEqual(unlistedSavedOpportunities(parseSavedItems('{"opportunityIds":["a"]}'), []), [{ id: 'a', snapshot: undefined }]);
});

test('Arcade records from storage cannot show impossible results', () => {
  const today = 20500;
  assert.equal(validRecord({ day: today + 1000, streak: 999999999 }, today), null);
  assert.equal(validRecord({ day: today, streak: 0 }, today), null);
  assert.equal(validRecord(null, today), null);
  assert.equal(validRecord('x', today), null);
  assert.deepEqual(validRecord({ day: today, streak: 3, seconds: 'abc', score: NaN }, today), { day: today, streak: 3 });
  assert.equal(validRecord({ day: today, streak: 999999999 }, today).streak <= today, true);
  assert.deepEqual(validRecord({ day: today, streak: 2, score: 7, played: [today, today + 5, 'x'] }, today), { day: today, streak: 2, score: 7, played: [today] });
});

test('source keeps the behaviours that only run in a browser', () => {
  const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  const tracker = read('components/opportunities/OpportunitiesDirectory.tsx');
  // A late URL sync must not overwrite another page's address.
  assert.match(tracker, /window\.location\.pathname !== '\/opportunities'\) return;/);
  assert.match(tracker, /filter-dialog__footer/);
  assert.match(tracker, /Reset filters/);
  assert.match(tracker, /No opportunities are listed right now/);
  const search = read('components/search/GlobalSearch.tsx');
  assert.match(search, /role="combobox"/);
  assert.match(search, /aria-activedescendant/);
  const leaderboard = read('components/games/Leaderboard.tsx');
  assert.match(leaderboard, /includes\('json'\)/);
});

test('symbols are searchable and punctuation alone matches nothing', () => {
  assert(searchMatcher('🚀')('Launch 🚀 intern'));
  assert(searchMatcher('c++')('C++ developer'));
  assert(searchMatcher('c#')('C# developer'));
  assert(!searchMatcher('.*')('anything'));
  assert(!searchMatcher('\\')('anything'));
  const collections = { careers: [{ slug: 'a', title: 'Chemist', summary: 'Lab work', tags: [] }], companies: [], industries: [], insights: [], opportunities: [] };
  assert.equal(groupSearch('.*', collections).Careers.length, 0);
});

test('a dotted country abbreviation ranks roles in that country first', async () => {
  const { opportunitiesV2: opportunities } = await import('../data/opportunities.ts');
  const { opportunityCountries } = await import('../lib/geography.ts');
  const collections = { careers: [], companies: [], industries: [], insights: [], opportunities };
  const dotted = groupSearch('U.S.', collections).Opportunities;
  assert.deepEqual(dotted, groupSearch('US', collections).Opportunities);
  const first = opportunities.find((item) => item.slug === dotted[0]?.href.split('/').pop());
  assert.ok(first && opportunityCountries(first).includes('US'));
});
