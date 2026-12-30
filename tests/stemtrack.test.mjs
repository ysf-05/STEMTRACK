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
import { filterOpportunities, filtersFromSearchParams, filtersToSearchParams, opportunityStatus, sortOpportunities } from '../lib/filters.ts';
import { canApplyToOpportunity, formatOpportunityLocations, isVerifiedOpportunity, opportunityCollectionLabel, opportunityRecordLabel } from '../lib/opportunity-presentation.ts';
import { rankMatches, scoreCareer, scoreCompany, scoreOpportunity } from '../lib/recommendations.ts';
import { groupSearch } from '../lib/search.ts';
import { emptySavedItems, parseSavedItems, SAVED_ITEMS_KEY, toggleSavedItem } from '../lib/saved.ts';
import { selectHomepageOpportunities } from '../lib/home-opportunities.ts';
import { indexCurrentOpportunitiesByIndustry, isCurrentPublicOpportunity } from '../lib/opportunities/discovery.ts';

const collections = { careers: careersV2, companies, industries: industriesV2, insights: insightsV2, opportunities: opportunitiesV2 };
const excludedCompanyIds = ['mubadala', 'adq', 'blackrock', 'goldman-sachs', 'temasek', 'gic', 'boeing', 'bae-systems', 'honeywell'];

test('industry index preserves current listing order and counts each industry once per listing', () => {
  const now = new Date('2026-07-22T12:00:00Z');
  const current = opportunitiesV2.find(item => isCurrentPublicOpportunity(item, now));
  assert.ok(current);
  const multi = { ...current, industries: ['Aerospace', 'Aerospace', 'Energy'] };
  const other = { ...multi, id: 'other', industries: ['Aerospace'] };
  const closed = { ...multi, sourceAvailability: 'closed' };
  const unverified = { ...multi, verified: false };
  const index = indexCurrentOpportunitiesByIndustry([multi, closed, unverified, other], now);
  assert.deepEqual(index.get('Aerospace'), [multi, other]);
  assert.deepEqual(index.get('Energy'), [multi]);
  assert.equal(index.has('Education'), false);
  assert.equal(indexCurrentOpportunitiesByIndustry([], now).size, 0);
});

test('recommendation scoring keeps stage and year hard while preferences remain soft', () => {
  const prefs = { ...emptyPreferences, stage: ['Undergraduate'], undergraduateYears: ['Penultimate year'], fields: ['Engineering'], work: ['Discover & Research'], industries: ['Advanced Materials'], locations: ['Europe'], opportunityTypes: ['Internship'] };
  const source = opportunitiesV2.find(item => item.id === 'opp-d0edc9a26146abe8');
  const opportunity = scoreOpportunity(source, prefs);
  assert.equal(opportunity.eligible, true);
  assert.ok(opportunity.score >= 20);
  assert.ok(opportunity.reasons.includes('Engineering'));
  const adjacent = scoreOpportunity(opportunitiesV2.find(item => item.id === 'opp-c2626b45ddc17bc7'), prefs);
  assert.equal(adjacent.eligible, true, 'A different STEM field is a soft preference, not an eligibility failure');
  const wrongYear = scoreOpportunity({ ...source, undergraduateYears: ['Penultimate year'] }, { ...prefs, undergraduateYears: ['First year'] });
  assert.equal(wrongYear.eligible, false);
});

test('legacy and current preferences are sanitised into the university stages and country codes', () => {
  const values = new Map([[LEGACY_PREFERENCES_KEY, JSON.stringify([['Undergraduate'], ['Chemistry'], ['Research & Development'], ['Energy'], ['Saudi Arabia'], ['Internship']])]]);
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  const migrated = loadPreferences(storage);
  assert.deepEqual(migrated?.work, ['Discover & Research']);
  assert.deepEqual(migrated?.locations, ['SA']);
  assert.equal(values.has(LEGACY_PREFERENCES_KEY), false);
  assert.equal(values.has(PREFERENCES_KEY), true);
  const cleaned = sanitisePreferences({ ...emptyPreferences, stage: ['PhD / Doctoral', 'Master’s'], undergraduateYears: ['Second year'], work: ['Invest & Commercialise'], locations: ['Global'], opportunityTypes: ['Career information'] });
  assert.deepEqual(cleaned?.stage, ['PhD / Doctoral', 'Master’s / Postgraduate']);
  assert.deepEqual(cleaned?.undergraduateYears, ['Intermediate year']);
  assert.deepEqual(cleaned?.work, []);
  assert.deepEqual(cleaned?.locations, []);
  assert.deepEqual(cleaned?.opportunityTypes, []);
});

test('opportunity filtering, sorting and URL state remain functional', () => {
  const filters = { keyword: '', opportunityType: 'Internship', field: 'Engineering', industry: 'Technology', stage: 'Undergraduate', year: '', location: 'Europe', status: 'Deadline not stated', careerFunction: '', employer: '' };
  const result = filterOpportunities(opportunitiesV2, filters, new Date('2026-09-02T00:00:00Z'));
  assert.ok(result.length >= 1);
  assert(result.every(item => item.opportunityType === 'Internship' && item.locations.includes('Europe')));
  const params = filtersToSearchParams(filters, 'deadline');
  assert.deepEqual(filtersFromSearchParams(params), filters);
  assert.equal(params.get('sort'), 'deadline');
  const recent = sortOpportunities(opportunitiesV2, 'recent');
  assert(recent.every((item, index) => index === 0 || recent[index - 1].dateAdded >= item.dateAdded));
});

test('saved search queries round-trip the seven-day verification filter and match only recently verified public roles', () => {
  const now = new Date('2026-09-02T00:00:00Z');
  const source = opportunitiesV2.find(item => item.id === 'opp-a55f8c7a7f6a14a8');
  assert.ok(source);
  const rows = [
    { ...source, id: 'fresh', lastVerified: '2026-09-01T00:00:00Z' },
    { ...source, id: 'old', lastVerified: '2026-08-26T00:00:00Z' },
    { ...source, id: 'future', lastVerified: '2026-09-03T00:00:00Z' },
    { ...source, id: 'warning', lastVerified: '2026-09-01T00:00:00Z', sourceAvailability: 'warning' },
    { ...source, id: 'closed', lastVerified: '2026-09-01T00:00:00Z', sourceAvailability: 'closed' },
    { ...source, id: 'unknown', lastVerified: undefined },
  ];
  const original = filtersFromSearchParams(new URLSearchParams('verified=7d'));
  const storedQuery = filtersToSearchParams(original, 'relevance').toString();
  const restored = filtersFromSearchParams(new URLSearchParams(storedQuery));
  assert.equal(restored.verified, '7d');
  assert.deepEqual(filterOpportunities(rows, restored, now).map(row => row.id), ['fresh']);
  assert.equal(filtersFromSearchParams(new URLSearchParams('verified=14d')).verified, undefined);
});

test('added and verified dates stay independent together, including after saving', () => {
  const now = new Date('2026-09-02T10:00:00Z');
  const source = opportunitiesV2.find(item => item.id === 'opp-a55f8c7a7f6a14a8');
  const today = '2026-09-02', old = '2026-08-26';
  const rows = [
    { ...source, id: 'both', dateAdded: today, lastVerified: today },
    { ...source, id: 'checked', dateAdded: old, lastVerified: today },
    { ...source, id: 'new', dateAdded: today, lastVerified: old },
    { ...source, id: 'closed', dateAdded: today, lastVerified: today, sourceAvailability: 'closed' },
  ];
  const matches = query => {
    const filters = filtersFromSearchParams(new URLSearchParams(query));
    const restored = filtersFromSearchParams(filtersToSearchParams(filters, 'recent'));
    return filterOpportunities(rows, restored, now).map(row => row.id);
  };
  assert.deepEqual(matches('verified=7d&added=7d'), ['both']);
  assert.deepEqual(matches('added=7d'), ['both', 'new']);
  assert.deepEqual(matches('verified=7d'), ['both', 'checked']);
  assert.deepEqual(matches('verified=7d&status=Closed'), []);
  assert.equal(filtersFromSearchParams(new URLSearchParams('added=14d')).added, undefined);
});

test('Tracker ignores unsupported status, field and year facets without changing valid facets or free text', () => {
  const invalid = filtersFromSearchParams(new URLSearchParams('status=typo&field=typo&year=typo&q=lab'));
  const noFacets = filtersFromSearchParams(new URLSearchParams('q=lab'));
  assert.deepEqual(invalid, noFacets);
  const valid = filtersFromSearchParams(new URLSearchParams('status=Rolling&field=Engineering&year=Final+year&q=lab'));
  assert.equal(valid.status, 'Rolling');
  assert.equal(valid.field, 'Engineering');
  assert.equal(valid.year, 'Final year');
  assert.equal(valid.keyword, 'lab');
});

test('global search matches opportunity location text, canonical country names and aliases', () => {
  const source = opportunitiesV2.find(item => item.slug === 'siemens-energy-graduate-engineer-2e31b6f5');
  const locationOnly = { ...source, title: 'Graduate engineer', summary: 'Join our team', tags: [], locationDisplayText: 'Newcastle, UK' };
  const withFixture = { ...collections, opportunities: [locationOnly] };
  for (const query of [' United Kingdom ', 'UK', 'Newcastle']) {
    assert.deepEqual(groupSearch(query, withFixture).Opportunities.map(item => item.href), ['/opportunities/' + source.slug]);
  }
  assert.deepEqual(groupSearch('Singapore', withFixture).Opportunities, []);
});

test('global search ranks an exact CA alias before four opportunity substring matches', () => {
  const source = opportunitiesV2.find(item => item.slug === 'siemens-energy-graduate-engineer-2e31b6f5');
  const canada = { ...source, slug: 'canada-role', locations: ['CA'], locationDetails: [{ city: 'Toronto', country: 'CA', region: 'North America' }], locationDisplayText: 'Toronto, Canada' };
  const others = Array.from({ length: 4 }, (_, i) => ({ ...source, slug: 'other-' + i, title: 'Calibration engineer' }));
  const fixture = { ...collections, opportunities: [...others, canada] };
  assert.deepEqual(groupSearch(' CA ', fixture).Opportunities.map(item => item.href), [
    '/opportunities/canada-role',
    '/opportunities/other-0',
    '/opportunities/other-1',
    '/opportunities/other-2',
  ]);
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

test('homepage fallback selects a deterministic, employer-diverse opportunity set', () => {
  assert.equal(opportunitiesV2.some(item => item.featured), false);
  const first = selectHomepageOpportunities(opportunitiesV2);
  const second = selectHomepageOpportunities(opportunitiesV2);
  assert.equal(first.length, 3);
  assert.deepEqual(first.map(item => item.id), second.map(item => item.id));
  assert.equal(new Set(first.map(item => item.companyName)).size, 3);
  assert(new Set(first.flatMap(item => item.educationStages)).size >= 3);
  assert(new Set(first.flatMap(item => item.industries)).size >= 4);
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
  assert.equal(careersV2.length, 18);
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
  assert(opportunityPrioritiesFor('School / Sixth Form').includes('Apprenticeship'));
  assert(opportunityPrioritiesFor('School / Sixth Form').includes('School-leaver / entry-level role'));
  assert(!opportunityPrioritiesFor('School / Sixth Form').includes('Graduate role'));
  assert(opportunityPrioritiesFor('Undergraduate', 'Final year').includes('Graduate role'));
  assert(opportunityPrioritiesFor('Master’s / Postgraduate').includes('Research placement'));
  assert(opportunityPrioritiesFor('Graduate / Early Career').includes('Graduate role'));
  const dataTypes = new Set(opportunitiesV2.map(item => item.opportunityType));
  assert([...dataTypes].every(type => opportunityTypes.includes(type)));
  assert(opportunityTypes.includes('Work experience'));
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

test('save controls use shared, collision-resistant action regions and accessible confirmation', () => {
  const button = readFileSync(new URL('../components/saved/SaveButton.tsx', import.meta.url), 'utf8');
  const footer = readFileSync(new URL('../components/shared/DetailHeroFooter.tsx', import.meta.url), 'utf8');
  const details = [
    '../components/careers/CareerDetail.tsx',
    '../components/companies/CompanyDetail.tsx',
    '../components/industries/IndustryDetail.tsx',
    '../components/opportunities/OpportunityDetail.tsx',
  ].map(file => readFileSync(new URL(file, import.meta.url), 'utf8')).join('\n');
  assert(button.includes("aria-pressed={saved}"));
  assert(button.includes('Saved to My Track'));
  assert(button.includes('<output className="save-feedback"'));
  assert(footer.includes('detail-hero-tags'));
  assert(footer.includes('detail-hero-actions'));
  assert.equal((details.match(/<DetailHeroFooter/g) ?? []).length, 4);
});

test('industry subsectors have complete card structure and individually rendered example work', () => {
  const detail = readFileSync(new URL('../components/industries/IndustryDetail.tsx', import.meta.url), 'utf8');
  assert(detail.includes('className="subsector-card"'));
  assert(detail.includes('subsector-card__number'));
  assert(detail.includes('subsector-card__examples'));
  assert(detail.includes('subsector.exampleWork.map'));
  assert(!detail.includes("subsector.exampleWork.join(' · ')"));
});

test('My Track explains its personal purpose, caps previews and keeps one mixed shortlist', () => {
  const results = readFileSync(new URL('../components/personalisation/PersonalisationResults.tsx', import.meta.url), 'utf8');
  assert(results.includes('Manage your applications and saved opportunities on this device'));
  assert(results.includes('<ApplicationStage'));
  assert(results.includes('now={now} showDeadline'));
  assert(results.includes('saved-preview-grid'));
  assert(results.includes('View all saved'));
  assert.match(results, /extras\.slice\(0,\s*all\s*\?\s*extras\.length\s*:\s*3/);
  assert.match(results, /selectOpportunityMatches\([\s\S]+preferences,\s*3,?\s*\)/);
  assert(results.includes('resolveSavedOpportunities'));
  assert(results.includes('saved.insightIds'));
  assert(results.includes('isCurrentPublicOpportunity'));
  assert(results.includes('Add deadline to calendar'));
  assert(!results.includes('score === 0'), 'Do not recommend known mismatches');
});

test('Careers keeps active fields visible, uses progressive disclosure and contextual crossovers', () => {
  const explorer = readFileSync(new URL('../components/careers/CareerExplorer.tsx', import.meta.url), 'utf8');
  const card = readFileSync(new URL('../components/careers/CareerCard.tsx', import.meta.url), 'utf8');
  assert(explorer.includes('preferredField={field || undefined}'));
  assert(card.includes('career.stemFields.includes(preferredField)'));
  assert(explorer.includes('const visibleLimit = isMobile ? 6 : 8'));
  assert(explorer.includes('Show more career directions'));
  assert(explorer.includes('setExpanded(false)'));
  assert(explorer.includes('contextual.slice(0, field ? 3 : 4)'));
  assert(explorer.includes("kind: fieldMatch ? ('direct' as const) : ('adjacent' as const)"));
});

test('prominent copy contains no internal design rationale or unverified hiring language', () => {
  const files = [
    '../components/careers/CareerExplorer.tsx',
    '../components/careers/CareerDetail.tsx',
    '../components/companies/CompanyDetail.tsx',
    '../components/insights/InsightArticle.tsx',
    '../components/personalisation/PersonalisationResults.tsx',
  ];
  const copy = files.map(file => readFileSync(new URL(file, import.meta.url), 'utf8')).join('\n');
  assert(!copy.includes('The explorer keeps adjacent directions visible instead of prescribing one answer.'));
  assert(!/Companies that hire this kind of talent|Roles this employer hires/.test(copy));
  assert(copy.includes('not evidence of a current vacancy'));
  assert(copy.includes('not verified current hiring'));
});

test('Insight article rhythm is explicit for headings, paragraphs, callouts and sections', () => {
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
  for (const selector of ['.article-body section+section', '.article-body h2', '.article-body p{', '.article-body p+p', '.article-body p+blockquote', '.article-body blockquote{', '.article-body blockquote+*']) {
    assert(css.includes(selector), `Missing explicit article rhythm rule: ${selector}`);
  }
  assert(/\.article-body p\{[^}]*margin:0/.test(css));
  assert(/\.article-body h2\{[^}]*margin:0 0/.test(css));
  assert(/\.article-body blockquote\{[^}]*margin:/.test(css));
});

test('opportunity presentation distinguishes demo, verified and unverified live records', () => {
  const live = opportunitiesV2[0];
  const demo = { ...live, id: 'demo-fixture', slug: 'demo-fixture', isDemo: true, publish: false, verified: false, applicationUrl: undefined, sourceUrl: '' };
  const verified = {
    ...live,
    id: 'verified-fixture',
    slug: 'verified-fixture',
    companyName: 'Verified Employer',
    title: 'Verified Engineering Programme',
    summary: 'A verified test fixture.',
    description: 'A verified test fixture used only by automated tests.',
    isDemo: false,
    verified: true,
    publish: true,
    reviewStatus: 'Approved',
    contentPolicyStatus: 'Clear',
    applicationUrl: 'https://example.com/apply',
    sourceUrl: 'https://example.com/programme',
    locationDisplayText: undefined,
    locationDetails: [{ city: 'London', country: 'United Kingdom', region: 'Europe' }],
    paidStatus: 'Paid',
    salaryText: 'Salary supplied by employer',
    eligibilityNotes: ['Confirm degree requirements at source.'],
    languageRequirements: ['English'],
    visaNotes: 'Check employer guidance.',
  };
  const unverified = { ...verified, id: 'unverified-fixture', verified: false };
  assert.equal(opportunityRecordLabel(demo), 'Demo opportunity');
  assert.equal(canApplyToOpportunity(demo), false);
  assert.equal(isVerifiedOpportunity(verified), true);
  assert.equal(canApplyToOpportunity(verified), true);
  assert.equal(opportunityRecordLabel(verified), 'Verified opportunity');
  assert.equal(formatOpportunityLocations(verified), 'London, United Kingdom');
  assert.equal(canApplyToOpportunity(unverified), false);
  assert.equal(opportunityStatus(unverified), 'Needs verification');
  assert.equal(opportunityCollectionLabel([demo]), 'SAMPLE OPPORTUNITIES');
  assert.equal(opportunityCollectionLabel([demo, verified]), 'OPPORTUNITIES');
});

test('verified application actions are guarded and demo copy is data-conditional', () => {
  const detail = readFileSync(new URL('../components/opportunities/OpportunityDetail.tsx', import.meta.url), 'utf8');
  const card = readFileSync(new URL('../components/opportunities/OpportunityCard.tsx', import.meta.url), 'utf8');
  const row = readFileSync(new URL('../components/opportunities/OpportunityRow.tsx', import.meta.url), 'utf8');
  assert(detail.includes('canApplyToOpportunity'));
  assert(detail.includes('Apply on employer site'));
  assert(detail.includes('rel="noopener noreferrer"'));
  assert(!detail.includes('Who this sample is designed for'));
  assert(card.includes('opportunityRecordLabel(opportunity)'));
  assert(row.includes('canApplyToOpportunity(opportunity)'));
});

test('unknown routes use the polished not-found boundary', () => {
  const routePage = readFileSync(new URL('../app/[...path]/page.tsx', import.meta.url), 'utf8');
  const notFoundPage = readFileSync(new URL('../app/not-found.tsx', import.meta.url), 'utf8');
  assert(routePage.includes('if (!(await isKnownPath(pathname))) notFound()'));
  assert(notFoundPage.includes('404 · PAGE NOT FOUND'));
  assert(notFoundPage.includes('Return to Discover'));
  assert(notFoundPage.includes('Open Tracker'));
  // /careers only redirects, so it is not offered as a way forward.
  assert(!notFoundPage.includes('href="/careers"'));
});

test('SEO metadata, canonicals, robots and sitemap are route-aware', () => {
  const metadata = readFileSync(new URL('../lib/site-metadata.ts', import.meta.url), 'utf8');
  const layout = readFileSync(new URL('../app/layout.tsx', import.meta.url), 'utf8');
  const catchall = readFileSync(new URL('../app/[...path]/page.tsx', import.meta.url), 'utf8');
  const robots = readFileSync(new URL('../app/robots.ts', import.meta.url), 'utf8');
  const sitemap = readFileSync(new URL('../app/sitemap.ts', import.meta.url), 'utf8');
  const config = readFileSync(new URL('../lib/site-config.ts', import.meta.url), 'utf8');
  assert(metadata.includes('alternates: { canonical: canonicalUrl }'));
  assert(metadata.includes('!isProductionDeployment'));
  assert(metadata.includes('!isCurrentPublicOpportunity(item)'));
  assert(metadata.includes("title: 'STEM Career Paths'"));
  assert(metadata.includes("title: 'STEM Employers & Companies'"));
  assert(metadata.includes('opportunityMetadataTitle(item)'));
  assert(layout.includes('template: siteConfig.titleTemplate'));
  assert(layout.includes("{ url: '/favicon.svg', type: 'image/svg+xml' }"));
  assert(catchall.includes('metadataForPath'));
  assert(robots.includes("disallow: ['/my-track', '/personalise']"));
  assert(robots.includes("disallow: '/'"));
  assert(sitemap.includes('listCurrent()'));
  assert(config.includes("url: 'https://stemtrack.org'"));
  assert(!metadata.includes('chatgpt.site'));
});

test('Contact page uses a distinct, natural mail action', () => {
  const page = readFileSync(new URL('../components/static/StaticPage.tsx', import.meta.url), 'utf8');
  const styles = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
  assert(page.includes('Questions, feedback or data corrections?'));
  assert(page.includes('Email us at {siteConfig.contactEmail}'));
  assert(page.includes('mailto:${siteConfig.contactEmail}'));
  assert(!page.includes('contact <a'));
  assert(styles.includes('.contact-callout'));
});

test('external URLs are explicit HTTPS destinations and never placeholders', () => {
  const urls = companies.filter((company) => company.website && company.websiteVerified).map((company) => company.website);
  for (const url of urls) {
    assert.doesNotThrow(() => new URL(url));
    assert.equal(new URL(url).protocol, 'https:');
    assert.notEqual(url, '#');
  }
  assert(opportunitiesV2.every((item) => item.isDemo === false && item.publicProjection && item.verified));
  assert(opportunitiesV2.every((item) => new URL(item.applicationUrl).protocol === 'https:' && new URL(item.sourceUrl).protocol === 'https:'));
});

test('editorial exclusions include gambling and alcohol-focused employment', () => {
  const text = JSON.stringify({ careersV2, companies, industriesV2, insightsV2, opportunitiesV2 }).toLowerCase();
  for (const phrase of ['investment banking', 'fixed income', 'quant trading', 'quantitative finance', 'weapons manufacturing', 'casino operator', 'alcohol producer']) {
    assert(!text.includes(phrase), phrase);
  }
});

test('employer mix deals one match per employer at a time without losing roles or changing newest order', () => {
  const rows = ['A', ' a ', 'B', 'A', 'C', 'B'].map((companyName, index) => ({
    id: String(index), companyName, dateAdded: '2026-01-0' + (6 - index),
  }));
  const mixed = sortOpportunities([...rows].reverse(), 'mix');
  assert.deepEqual(mixed.map(r => r.id), ['0', '2', '4', '1', '5', '3']);
  assert.deepEqual(sortOpportunities(rows.slice(0, 2), 'mix'), rows.slice(0, 2));
  assert.deepEqual(sortOpportunities(rows, 'recent'), rows);
  assert.deepEqual(sortOpportunities([], 'mix'), []);
});

test('a newer verification warning cannot take the first slot for that employer', () => {
  const rows = ['A', 'B', 'B', 'A'].map((companyName, index) => ({
    id: String(index), companyName, dateAdded: '2026-01-0' + (6 - index),
    recordKind: 'public', sourceAvailability: index === 0 ? 'warning' : 'active',
  }));
  assert.deepEqual(sortOpportunities(rows, 'mix').map(r => r.id), ['1', '3', '2', '0']);
});
