import type { Opportunity, OpportunityStatus, Preferences } from '@/data/types';
import { isPublishableOpportunity } from './opportunities/schema.ts';

import { locationChoice, locationMatches, opportunityCountries } from './geography.ts';
import { inUniversityScope } from './opportunities/university.ts';

export interface OpportunityFilters { keyword:string; opportunityType:string; field:string; industry:string; stage:string; year:string; location:string; status:string }
export type OpportunitySort='relevance'|'deadline'|'recent';
export const emptyOpportunityFilters:OpportunityFilters={keyword:'',opportunityType:'',field:'',industry:'',stage:'',year:'',location:'',status:''};

export function opportunityStatus(opportunity:Opportunity, now=new Date()):OpportunityStatus {
  if(!opportunity.isDemo && !isPublishableOpportunity(opportunity)) return 'Needs verification';
  if (opportunity.recordKind === 'public' && opportunity.sourceAvailability === 'closed') return 'Closed';
  if (opportunity.recordKind === 'public' && opportunity.sourceAvailability === 'review') {
    if (!opportunity.deadline || now.getTime() <= Date.parse(opportunity.deadline + 'T23:59:59Z')) return 'Needs verification';
  }
  if(opportunity.deadlineType==='Rolling') return 'Rolling';
  if(opportunity.deadlineType==='Not stated'||!opportunity.deadline) return 'Deadline not stated';
  const days=(new Date(`${opportunity.deadline}T23:59:59Z`).getTime()-now.getTime())/86_400_000;
  if(days<0) return 'Closed';
  return days<=21?'Closing soon':'Open';
}

export function filterOpportunities(items:Opportunity[],filters:OpportunityFilters,now=new Date()):Opportunity[]{
  const q=filters.keyword.trim().toLowerCase();
  return items.filter(item=>inUniversityScope(item)&&(filters.status || !['Closed','Needs verification'].includes(opportunityStatus(item,now)))&&(!q||[item.title,item.companyName,item.summary,...item.tags].join(' ').toLowerCase().includes(q))&&(!filters.opportunityType||item.opportunityType===filters.opportunityType)&&(!filters.field||item.stemFields.includes(filters.field))&&(!filters.industry||item.industries.includes(filters.industry))&&(!filters.stage||item.educationStages.includes(filters.stage as Opportunity['educationStages'][number]))&&(!filters.year||item.undergraduateYears.includes(filters.year as Opportunity['undergraduateYears'][number]))&&(!filters.location||locationMatches(filters.location,opportunityCountries(item)))&&(!filters.status||opportunityStatus(item,now)===filters.status));
}

function relevance(item:Opportunity,prefs?:Preferences):number{
  if(!prefs)return item.featured?1:0;
  return prefs.fields.filter(x=>item.stemFields.includes(x)).length*4+prefs.industries.filter(x=>item.industries.includes(x)).length*3+prefs.locations.filter(x=>locationMatches(x,opportunityCountries(item))).length*3+prefs.opportunityTypes.filter(x=>item.opportunityType===x).length*3+prefs.stage.filter(x=>item.educationStages.includes(x)).length*4+prefs.undergraduateYears.filter(x=>item.undergraduateYears.includes(x)).length*2;
}

export function sortOpportunities(items:Opportunity[],sort:OpportunitySort,prefs?:Preferences):Opportunity[]{
  return [...items].sort((a,b)=>sort==='recent'?b.dateAdded.localeCompare(a.dateAdded):sort==='deadline'?(a.deadline??'9999-12-31').localeCompare(b.deadline??'9999-12-31'):relevance(b,prefs)-relevance(a,prefs)||Number(b.featured)-Number(a.featured)||a.title.localeCompare(b.title));
}

export function filtersFromSearchParams(params:URLSearchParams):OpportunityFilters{return {keyword:params.get('q')??'',opportunityType:params.get('type')??'',field:params.get('field')??'',industry:params.get('industry')??'',stage:params.get('stage')??'',year:params.get('year')??'',location:locationChoice(params.get('location')??'')??'',status:params.get('status')??''};}
export function filtersToSearchParams(filters:OpportunityFilters,sort:OpportunitySort):URLSearchParams{const params=new URLSearchParams();const keys:Record<keyof OpportunityFilters,string>={keyword:'q',opportunityType:'type',field:'field',industry:'industry',stage:'stage',year:'year',location:'location',status:'status'};for(const [key,param] of Object.entries(keys) as [keyof OpportunityFilters,string][])if(filters[key])params.set(param,filters[key]);if(sort!=='relevance')params.set('sort',sort);return params;}
