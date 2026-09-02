import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { opportunitiesV2 } from '../data/opportunities.ts';
import { careerCrossovers, careersV2 } from '../data/careers.ts';
import { industriesV2 } from '../data/industries.ts';
import { insightsV2 } from '../data/insights.ts';
import { companies } from '../data/companies.ts';
import { educationStages, industryNames, locations, opportunityPrioritiesFor, opportunityTypes, stemFields, undergraduateYears, workStyles } from '../data/taxonomies.ts';
import { emptyPreferences, LEGACY_PREFERENCES_KEY, loadPreferences, PREFERENCES_KEY, sanitisePreferences } from '../lib/preferences.ts';
import { filterOpportunities, filtersFromSearchParams, filtersToSearchParams, sortOpportunities } from '../lib/filters.ts';
import { rankMatches, scoreCareer, scoreCompany, scoreOpportunity } from '../lib/recommendations.ts';
import { groupSearch } from '../lib/search.ts';
import { emptySavedItems, parseSavedItems, SAVED_ITEMS_KEY, toggleSavedItem } from '../lib/saved.ts';

const collections = { careers: careersV2, companies, industries: industriesV2, insights: insightsV2, opportunities: opportunitiesV2 };
const excludedCompanyIds = ['mubadala', 'adq', 'blackrock', 'goldman-sachs', 'temasek', 'gic', 'boeing', 'bae-systems', 'honeywell'];

test('recommendation scoring keeps stage and year hard while preferences remain soft', () => {
  const prefs = { ...emptyPreferences, stage: ['Undergraduate'], undergraduateYears: ['Penultimate year'], fields: ['Chemistry'], work: ['Discover & Research'], industries: ['Advanced Materials'], locations: ['UK'], opportunityTypes: ['Industrial placement'] };
  const opportunity = scoreOpportunity(opportunitiesV2[0], prefs);
  assert.equal(opportunity.eligible, true);
  assert.ok(opportunity.score >= 20);
  assert.ok(opportunity.reasons.includes('Chemistry'));
  const adjacent = scoreOpportunity(opportunitiesV2.find(item => item.id === 'opp-07'), prefs);
  assert.equal(adjacent.eligible, true, 'A different STEM field is a soft preference, not an eligibility failure');
  const wrongYear = scoreOpportunity(opportunitiesV2.find(item => item.id === 'opp-03'), { ...prefs, undergraduateYears: ['First year'] });
  assert.equal(wrongYear.eligible, false);
});

test('legacy and current preferences are sanitised into the neutral V1 vocabulary', () => {
  const values = new Map([[LEGACY_PREFERENCES_KEY, JSON.stringify([['Undergraduate'], ['Chemistry'], ['Research & Development'], ['Energy'], ['Saudi Arabia'], ['Internship']])]]);
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  const migrated = loadPreferences(storage);
  assert.deepEqual(migrated?.work, ['Discover & Research']);
  assert.deepEqual(migrated?.locations, ['Middle East']);
  assert.equal(values.has(LEGACY_PREFERENCES_KEY), false);
  assert.equal(values.has(PREFERENCES_KEY), true);
  const cleaned = sanitisePreferences({ ...emptyPreferences, stage: ['PhD / Doctoral', 'Master’s'], undergraduateYears: ['Second year'], work: ['Invest & Commercialise'], locations: ['Global'], opportunityTypes: ['Career information'] });
  assert.deepEqual(cleaned?.stage, ['Master’s / Postgraduate']);
  assert.deepEqual(cleaned?.undergraduateYears, ['Intermediate year']);
  assert.deepEqual(cleaned?.work, []);
  assert.deepEqual(cleaned?.locations, []);
  assert.deepEqual(cleaned?.opportunityTypes, []);
});

test('opportunity filtering, sorting and URL state remain functional', () => {
  const filters = { keyword: '', opportunityType: 'Industrial placement', field: 'Chemistry', industry: 'Advanced Materials', stage: 'Undergraduate', year: 'Penultimate year', location: 'UK', status: '' };
  const result = filterOpportunities(opportunitiesV2, filters, new Date('2026-09-02T00:00:00Z'));
  assert.equal(result.length, 1);
  assert.equal(result[0].id, 'opp-01');
  const params = filtersToSearchParams(filters, 'deadline');
  assert.deepEqual(filtersFromSearchParams(params), filters);
  assert.equal(params.get('sort'), 'deadline');
  assert.equal(sortOpportunities(opportunitiesV2, 'recent')[0].id, 'opp-03');
});

test('V1 geography is coherent and Global is not modelled as a place', () => {
  assert.deepEqual(locations, ['UK', 'USA', 'UAE', 'Europe', 'Middle East']);
  assert(!locations.includes('Saudi Arabia'));
  assert(!locations.includes('Global'));
  assert(!locations.includes('Asia'));
  assert(companies.every(company => company.locations.every(location => locations.includes(location))));
  assert(opportunitiesV2.every(item => item.locations.every(location => locations.includes(location))));
  assert(companies.some(company => company.locationDetails?.some(location => location.region === 'Asia')), 'Underlying geography can retain a region not exposed as a V1 preference');
});

test('finance, direct weapons manufacturing and obsolete work-style entities are absent', () => {
  assert(!industryNames.includes('Finance & Investment'));
  assert(!industriesV2.some(industry => industry.id === 'finance-investment'));
  assert(!workStyles.includes('Invest & Commercialise'));
  assert(workStyles.includes('Commercialise & Grow'));
  assert(!careersV2.some(career => career.id === 'deep-tech-investor'));
  assert(careersV2.some(career => career.id === 'technical-product-manager'));
  assert(excludedCompanyIds.every(id => !companies.some(company => company.id === id)));
  assert(!companies.some(company => company.companyType === 'Investment firm'));
});

test('featured employers are explicitly curated, balanced, unique and sort first', () => {
  const featured = companies.filter(company => company.featured);
  assert.deepEqual(featured.map(company => company.id).sort(), ['airbus', 'asml', 'astrazeneca', 'climeworks', 'medtronic', 'microsoft', 'siemens-energy', 'thermo-fisher-scientific'].sort());
  assert.equal(new Set(featured.map(company => company.id)).size, featured.length);
  const sorted = [...companies].sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name));
  assert(sorted.slice(0, featured.length).every(company => company.featured));
  assert(new Set(companies.map(company => company.id)).size === companies.length);
});

test('company cards and brand render no generated monograms', () => {
  const brand = readFileSync(new URL('../components/layout/Brand.tsx', import.meta.url), 'utf8');
  const card = readFileSync(new URL('../components/companies/CompanyCard.tsx', import.meta.url), 'utf8');
  const detail = readFileSync(new URL('../components/companies/CompanyDetail.tsx', import.meta.url), 'utf8');
  assert(!brand.includes('<i>ST</i>'));
  assert(!card.includes('company-monogram'));
  assert(!detail.includes('company-monogram'));
});

test('Careers is field-first, data-driven and contains no removed career', () => {
  const explorer = readFileSync(new URL('../components/careers/CareerExplorer.tsx', import.meta.url), 'utf8');
  assert(explorer.indexOf('YOUR STEM BACKGROUND') < explorer.indexOf('HOW YOU LIKE TO WORK'));
  assert.equal(careerCrossovers.length, 27);
  for (const field of stemFields) assert(careerCrossovers.filter(path => path.from === field).length >= 3, `${field} needs at least three crossover directions`);
  assert(careerCrossovers.every(path => careersV2.some(career => career.slug === path.careerSlug)));
  assert(!careerCrossovers.some(path => /invest|trading/i.test(path.to)));
});

test('Insights is editorially broad without a permanent region category', () => {
  const categories = new Set(insightsV2.map(item => item.category));
  assert(!categories.has('The Gulf'));
  assert.deepEqual([...categories].sort(), ['Applications', 'Careers', 'Industries & Technology', 'Research & Study', 'Skills & Work'].sort());
  const represented = new Set(insightsV2.flatMap(item => item.tags));
  for (const field of ['Biology', 'Physics', 'Engineering', 'Computer Science', 'Chemistry', 'Medicine']) assert(represented.has(field));
  assert.equal(insightsV2.filter(item => item.featured).length, 1);
  assert(insightsV2.every(item => item.bodySections.length >= 5));
  assert(insightsV2.every(item => item.bodySections.flatMap(section => section.paragraphs).join(' ').split(/\s+/).length >= 200));
});

test('all industries provide structured depth for practical exploration', () => {
  assert.equal(industriesV2.length, 11);
  for (const industry of industriesV2) {
    assert(industry.subsectors.length >= 4, `${industry.name} subsectors`);
    assert(industry.subsectors.every(item => item.description.length > 45 && item.exampleWork.length >= 3));
    assert(industry.keyTechnologies.length >= 4, `${industry.name} technologies`);
    assert(industry.keyTechnologies.every(item => item.description.length > 35 && item.whyItMatters.length > 25));
    assert(industry.careerFunctions.length >= 4, `${industry.name} functions`);
    assert(industry.careerFunctions.every(item => item.exampleTasks.length >= 3 && item.relevantFields.length >= 2));
    assert(industry.backgroundFits.length >= 3, `${industry.name} background mapping`);
    assert(industry.exampleProjects.length >= 4);
    assert(industry.studentEntryPoints.length >= 4);
  }
});

test('career profiles fulfil their card promise with specific work and entry guidance', () => {
  assert.equal(careersV2.length, 15);
  assert(careersV2.every(career => career.description.length > 90));
  assert(careersV2.every(career => career.typicalTasks.length >= 3 && career.skills.length >= 5));
  assert(careersV2.every(career => career.projectExample.length > 75));
  assert.equal(new Set(careersV2.map(career => career.projectExample)).size, careersV2.length);
  assert(careersV2.every(career => career.educationRoutes.length >= 3 && career.pathwaySteps.length >= 2));
});

test('saved careers, companies and insights persist and can be removed independently', () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  toggleSavedItem('career', careersV2[0].id, storage);
  toggleSavedItem('company', companies[0].id, storage);
  toggleSavedItem('insight', insightsV2[0].id, storage);
  let saved = parseSavedItems(values.get(SAVED_ITEMS_KEY));
  assert.deepEqual(saved.careerIds, [careersV2[0].id]);
  assert.deepEqual(saved.companyIds, [companies[0].id]);
  assert.deepEqual(saved.insightIds, [insightsV2[0].id]);
  toggleSavedItem('career', careersV2[0].id, storage);
  saved = parseSavedItems(values.get(SAVED_ITEMS_KEY));
  assert.deepEqual(saved.careerIds, []);
  assert.deepEqual(parseSavedItems('{bad json'), emptySavedItems);
});

test('ordinary UI copy does not expose build notes or prompt language', () => {
  const files = [
    '../components/home/Home.tsx',
    '../components/careers/CareerExplorer.tsx',
    '../components/companies/CompaniesExplorer.tsx',
    '../components/companies/CompanyDetail.tsx',
    '../components/personalisation/PersonalisationFlow.tsx',
    '../components/personalisation/PersonalisationResults.tsx',
    '../components/opportunities/OpportunityDetail.tsx',
    '../components/static/StaticPage.tsx',
  ];
  const copy = files.map(file => readFileSync(new URL(file, import.meta.url), 'utf8')).join('\n').toLowerCase();
  for (const phrase of ['placeholder page', 'current v1', 'data model', 'implementation note', 'prompt instruction', 'strong preference signals', 'separate list']) assert(!copy.includes(phrase), phrase);
});

test('companies use a progressive first batch without limiting full-dataset search', () => {
  const explorer = readFileSync(new URL('../components/companies/CompaniesExplorer.tsx', import.meta.url), 'utf8');
  assert(companies.length >= 74);
  assert(explorer.includes('const COMPANY_BATCH_SIZE = 21'));
  assert(explorer.indexOf('.filter(') < explorer.indexOf('.slice(0, visibleCount)'));
  assert(explorer.includes('setVisibleCount(COMPANY_BATCH_SIZE)'));
});

test('Personalisation exposes stage-aware, data-backed opportunity priorities', () => {
  assert.deepEqual(educationStages, ['School / Sixth Form', 'Undergraduate', 'Master’s / Postgraduate', 'Graduate / Early Career']);
  assert.deepEqual(undergraduateYears, ['First year', 'Intermediate year', 'Penultimate year', 'Final year']);
  assert(!opportunityTypes.includes('Career information'));
  assert(!educationStages.includes('PhD / Doctoral'));
  assert(opportunityPrioritiesFor('School / Sixth Form').includes('Insight / spring programme'));
  assert(!opportunityPrioritiesFor('School / Sixth Form').includes('Graduate role'));
  assert(opportunityPrioritiesFor('Undergraduate', 'Final year').includes('Graduate role'));
  assert(opportunityPrioritiesFor('Master’s / Postgraduate').includes('Research placement'));
  assert(opportunityPrioritiesFor('Graduate / Early Career').includes('Graduate role'));
  const dataTypes = new Set(opportunitiesV2.map(item => item.opportunityType));
  assert(opportunityTypes.every(type => dataTypes.has(type)));
});

test('recommendation pipeline ranks adjacent careers and neutral employers', () => {
  const prefs = { ...emptyPreferences, stage: ['Undergraduate'], undergraduateYears: ['Intermediate year'], fields: ['Chemistry'], work: ['Advise & Strategise'], industries: ['Energy'], locations: ['UK'], opportunityTypes: ['Internship'] };
  const careers = rankMatches(careersV2, scoreCareer, prefs);
  assert(careers.slice(0, 5).some(match => match.item.id === 'strategy-consultant'));
  const employers = rankMatches(companies, scoreCompany, prefs);
  assert(employers.every(match => !excludedCompanyIds.includes(match.item.id)));
});

test('global search returns no excluded career or employer records', () => {
  for (const query of ['investment banking', 'quant trading', 'asset management', 'weapons']) {
    const groups = groupSearch(query, collections);
    assert.equal(Object.values(groups).flat().length, 0, query);
  }
  const semiconductor = groupSearch('semiconductor', collections);
  assert.ok(semiconductor.Careers.length > 0);
  assert.ok(semiconductor.Companies.length > 0);
  assert.ok(semiconductor.Industries.length > 0);
  assert.ok(semiconductor.Insights.length > 0);
  assert.ok(semiconductor.Opportunities.length > 0);
});

test('all seeded relationships resolve after removals', () => {
  const careerIds = new Set(careersV2.map(item => item.id));
  const companyIds = new Set(companies.map(item => item.id));
  const industryIds = new Set(industriesV2.map(item => item.id));
  const insightIds = new Set(insightsV2.map(item => item.id));
  const opportunityIds = new Set(opportunitiesV2.map(item => item.id));
  for (const career of careersV2) {
    career.exampleCompanyIds.forEach(id => assert(companyIds.has(id), `Missing company ${id} from ${career.id}`));
    career.relatedCareerIds.forEach(id => assert(careerIds.has(id), `Missing career ${id} from ${career.id}`));
  }
  for (const industry of industriesV2) {
    industry.careerIds.forEach(id => assert(careerIds.has(id), `Missing career ${id} from ${industry.id}`));
    industry.companyIds.forEach(id => assert(companyIds.has(id), `Missing company ${id} from ${industry.id}`));
    industry.relatedInsightIds.forEach(id => assert(insightIds.has(id), `Missing insight ${id} from ${industry.id}`));
  }
  for (const insight of insightsV2) {
    insight.relatedCareerIds.forEach(id => assert(careerIds.has(id), `Missing career ${id} from ${insight.id}`));
    insight.relatedIndustryIds.forEach(id => assert(industryIds.has(id), `Missing industry ${id} from ${insight.id}`));
    insight.relatedCompanyIds.forEach(id => assert(companyIds.has(id), `Missing company ${id} from ${insight.id}`));
    insight.relatedOpportunityIds.forEach(id => assert(opportunityIds.has(id), `Missing opportunity ${id} from ${insight.id}`));
  }
});
