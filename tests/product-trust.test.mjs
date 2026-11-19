import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { careersV2 } from '../data/careers.ts';
import { companies } from '../data/companies.ts';
import { opportunitiesV2 } from '../data/opportunities.ts';
import { companyOpportunitiesFor, industryOpportunitiesFor } from '../lib/opportunities/discovery.ts';
import { careerOpportunitiesFor, companyCareersFor, scoreCareerOpportunity, scoreCompanyCareer } from '../lib/relationships.ts';
import { parseSavedItems, resolveSavedOpportunities, toggleSavedItem, SAVED_ITEMS_KEY } from '../lib/saved.ts';
import { staticPageCopy } from '../data/site-copy.ts';

const now = new Date('2026-09-08T12:00:00Z');
const career = (id) => careersV2.find((item) => item.id === id);
const company = (id) => companies.find((item) => item.id === id);
const medtronic = opportunitiesV2.find((item) => item.companyId === 'medtronic');
const invalidVariants = (item) => [
  { ...item, id: 'closed', deadlineType: 'Fixed', deadline: '2020-01-01' },
  { ...item, id: 'held', recordKind: 'private-review', reviewStatus: 'Hold', publish: false },
  { ...item, id: 'private-approved', recordKind: 'private-review', reviewStatus: 'Approved', contentPolicyStatus: 'Clear', publish: true },
  { ...item, id: 'unverified', verified: false },
];

test('company opportunities require canonical ownership, never fill, and exclude private/closed records', () => {
  for (const id of ['asml', 'siemens-energy', 'medtronic', 'johnson-matthey']) {
    const selected = companyOpportunitiesFor(id, opportunitiesV2, 3, now);
    assert.equal(selected.length, ({ asml: 0, 'siemens-energy': 3, medtronic: 3, 'johnson-matthey': 0 })[id]);
    assert(selected.every((item) => item.companyId === id));
    assert.deepEqual(selected, companyOpportunitiesFor(id, [...opportunitiesV2].reverse(), 3, now));
  }
  assert.deepEqual(companyOpportunitiesFor('microsoft', opportunitiesV2), []);
  for (const count of [0, 1, 2]) {
    const own = opportunitiesV2.filter((item) => item.companyId === 'medtronic').slice(0, count);
    const candidates = [...opportunitiesV2.filter((item) => item.companyId !== 'medtronic'), ...own, ...invalidVariants(medtronic)];
    assert.equal(companyOpportunitiesFor('medtronic', candidates, 3, now).length, count);
  }
  assert.deepEqual(companyOpportunitiesFor('asml', [{ ...medtronic, companyName: 'ASML' }]), []);
});

test('career role evidence outranks broad overlap and weak school/operator work', () => {
  const materials = career('materials-scientist');
  const research = opportunitiesV2.find((item) => item.roleFamily === 'Sorbent Characterisation');
  const direct = { ...research, locationDetails: [{ country: 'United States', region: 'North America' }] };
  const weak = opportunitiesV2.filter((item) => item.companyId === 'johnson-matthey');
  assert(scoreCareerOpportunity(materials, direct, now).score >= 23);
  assert(weak.every((item) => !scoreCareerOpportunity(materials, item, now)));
  assert.deepEqual(careerOpportunitiesFor(materials, [...weak, direct], { now }).map(({ item }) => item.id), [direct.id]);
  assert.equal(careerOpportunitiesFor(materials, [direct, ...invalidVariants(direct)], { now }).length, 1);
  const broad = { ...direct, title: 'General programme', roleFamily: 'General work', summary: '', description: '', programmeDetails: [] };
  assert.equal(scoreCareerOpportunity(materials, broad, now), undefined);
  assert.deepEqual(careerOpportunitiesFor(materials, [broad], { now }), []);
});

test('technical career pages do not pad with unrelated manufacturing and data/consulting evidence ranks strongly', () => {
  const genericAirbus = opportunitiesV2.filter((item) => item.companyId === 'airbus' && /Industrial|Operations/.test(item.title));
  for (const id of ['materials-scientist', 'battery-scientist', 'data-scientist', 'technology-consultant']) {
    assert.deepEqual(careerOpportunitiesFor(career(id), genericAirbus, { now }), []);
    const selected = careerOpportunitiesFor(career(id), opportunitiesV2, { now });
    assert(selected.length > 0);
    assert(selected.every((result) => result.score >= 23));
    assert.deepEqual(selected, careerOpportunitiesFor(career(id), [...opportunitiesV2].reverse(), { now }));
  }
  assert.equal(careerOpportunitiesFor(career('materials-scientist'), opportunitiesV2, { now }).length, 1);
  assert.equal(careerOpportunitiesFor(career('technology-consultant'), opportunitiesV2, { now })[0].item.companyId, 'basf');
  assert(careerOpportunitiesFor(career('data-scientist'), opportunitiesV2, { now }).every(({ item }) => /Data|Predictive/.test(item.title)));
});

test('company careers rank direct technical paths above generic advice without censoring supported consulting', () => {
  assert.equal(companyCareersFor(company('asml'), careersV2)[0].item.id, 'semiconductor-process-engineer');
  for (const id of ['asml', 'medtronic', 'siemens-energy']) {
    const selected = companyCareersFor(company(id), careersV2);
    assert(selected.length > 0);
    assert(!selected.some(({ item }) => item.id === 'strategy-consultant'));
    assert.deepEqual(selected, companyCareersFor(company(id), [...careersV2].reverse()));
  }
  assert(scoreCompanyCareer(company('microsoft'), career('technology-consultant')));
  const unrelated = { ...company('asml'), industries: [], stemFields: [], careerFunctions: [] };
  assert.deepEqual(companyCareersFor(unrelated, careersV2), []);
});

test('industry discovery shares public/current gating', () => {
  assert.deepEqual(industryOpportunitiesFor('Healthcare / MedTech', invalidVariants(medtronic), now), []);
});

test('opportunity saves preserve old storage, persist, deduplicate and unsave independently', () => {
  const old = { version: 1, careerIds: ['materials-scientist'], companyIds: ['asml'], insightIds: ['career-experiments'] };
  const values = new Map([[SAVED_ITEMS_KEY, JSON.stringify(old)]]);
  const storage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  assert.deepEqual(parseSavedItems(values.get(SAVED_ITEMS_KEY)).opportunityIds, []);
  toggleSavedItem('opportunity', medtronic.id, storage);
  const saved = parseSavedItems(values.get(SAVED_ITEMS_KEY));
  assert.deepEqual(saved, { ...old, opportunityIds: [medtronic.id] });
  assert.deepEqual(resolveSavedOpportunities(saved, opportunitiesV2), [medtronic]);
  assert.deepEqual(parseSavedItems(JSON.stringify({ ...saved, opportunityIds: [medtronic.id, medtronic.id, null, 7] })).opportunityIds, [medtronic.id]);
  toggleSavedItem('opportunity', medtronic.id, storage);
  assert.deepEqual(parseSavedItems(values.get(SAVED_ITEMS_KEY)), { ...old, opportunityIds: [] });
});

test('saved IDs cannot reveal private/held records and stale IDs are safely omitted', () => {
  const closed = invalidVariants(medtronic)[0];
  const candidates = [medtronic, ...invalidVariants(medtronic)];
  const saved = parseSavedItems(JSON.stringify({ opportunityIds: [...candidates.map((item) => item.id), 'missing', medtronic.id] }));
  assert.deepEqual(resolveSavedOpportunities(saved, candidates).map((item) => item.id), [medtronic.id, closed.id]);
  assert.deepEqual(resolveSavedOpportunities(saved, []), []);
  assert.deepEqual(parseSavedItems('null').opportunityIds, []);
});

test('public trust copy describes verified real opportunities and retains limits', () => {
  const text = JSON.stringify(staticPageCopy);
  assert(!/sample programmes|labelled demonstrations|demo data/i.test(text));
  for (const phrase of ['official source and last-reviewed date', 'does not guarantee eligibility', 'does not claim continuous monitoring', 'hiring outcomes']) assert(text.includes(phrase));
  const companySource = readFileSync(new URL('../components/companies/CompanyDetail.tsx', import.meta.url), 'utf8');
  const careerSource = readFileSync(new URL('../components/careers/CareerDetail.tsx', import.meta.url), 'utf8');
  assert(companySource.includes('companyOpportunitiesFor(company.id, opportunitiesV2)'));
  assert(careerSource.includes('careerOpportunitiesFor(career, opportunitiesV2)'));
});
