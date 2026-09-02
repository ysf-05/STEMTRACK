import test from 'node:test';
import assert from 'node:assert/strict';
import { opportunitiesV2 } from '../data/opportunities.ts';
import { careersV2 } from '../data/careers.ts';
import { industriesV2 } from '../data/industries.ts';
import { insightsV2 } from '../data/insights.ts';
import { companies } from '../data/companies.ts';
import { emptyPreferences, LEGACY_PREFERENCES_KEY, loadPreferences, PREFERENCES_KEY } from '../lib/preferences.ts';
import { filterOpportunities, filtersFromSearchParams, filtersToSearchParams, sortOpportunities } from '../lib/filters.ts';
import { scoreCareer, scoreOpportunity } from '../lib/recommendations.ts';
import { groupSearch } from '../lib/search.ts';

test('recommendation scoring is type-specific and transparent',()=>{const prefs={...emptyPreferences,stage:['Undergraduate'],undergraduateYears:['Penultimate year'],fields:['Chemistry'],work:['Discover & Research'],industries:['Advanced Materials'],locations:['UK'],opportunityTypes:['Internship']};const opportunity=scoreOpportunity(opportunitiesV2[0],prefs),career=scoreCareer(careersV2[0],prefs);assert.equal(opportunity.eligible,true);assert.ok(opportunity.score>=15);assert.ok(opportunity.reasons.includes('Chemistry'));assert.ok(career.score>0);});

test('legacy orbital preferences migrate once to the versioned STEMTRACK key',()=>{const values=new Map([[LEGACY_PREFERENCES_KEY,JSON.stringify([['Undergraduate'],['Chemistry'],['Research & Development'],['Energy'],['UAE'],['Internship']])]]);const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};const migrated=loadPreferences(storage);assert.deepEqual(migrated?.work,['Discover & Research']);assert.equal(values.has(LEGACY_PREFERENCES_KEY),false);assert.equal(values.has(PREFERENCES_KEY),true);});

test('opportunity filtering applies field, location and type together',()=>{const filters={keyword:'',opportunityType:'Internship',field:'Chemistry',industry:'',stage:'Undergraduate',year:'Penultimate year',location:'UK',status:''};const result=filterOpportunities(opportunitiesV2,filters,new Date('2026-09-02T00:00:00Z'));assert.ok(result.length>0);assert.ok(result.every(item=>item.opportunityType==='Internship'&&item.stemFields.includes('Chemistry')&&item.locations.includes('UK')));});

test('opportunity sorting supports deadline and recently added',()=>{const deadline=sortOpportunities(opportunitiesV2,'deadline'),recent=sortOpportunities(opportunitiesV2,'recent');assert.equal(deadline[0].slug,'materials-r-and-d-industrial-placement');assert.equal(recent[0].slug,'biotech-discovery-summer-internship');});

test('URL filter state round-trips through search parameters',()=>{const filters={keyword:'battery',opportunityType:'Internship',field:'Chemistry',industry:'Energy',stage:'Undergraduate',year:'Penultimate year',location:'UAE',status:'Open'};const params=filtersToSearchParams(filters,'deadline'),parsed=filtersFromSearchParams(params);assert.deepEqual(parsed,filters);assert.equal(params.get('sort'),'deadline');});

test('global search groups results by entity type',()=>{const groups=groupSearch('semiconductor',{careers:careersV2,companies,industries:industriesV2,insights:insightsV2,opportunities:opportunitiesV2});assert.ok(groups.Careers.length>0);assert.ok(groups.Companies.length>0);assert.ok(groups.Industries.length>0);assert.ok(groups.Insights.length>0);assert.ok(groups.Opportunities.length>0);});
