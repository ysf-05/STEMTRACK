import type { Career, Company, Industry, Insight, Opportunity } from '@/data/types';

import { searchMatcher } from './filters.ts';
import { isCurrentPublicOpportunity } from './opportunities/discovery.ts';
import { locationLabel, locationMatches, opportunityCountries } from './geography.ts';

export type SearchKind='Careers'|'Companies'|'Industries'|'Insights'|'Opportunities';
export interface SearchResult{kind:SearchKind;title:string;description:string;href:string;tags:string[]}
export interface SearchCollections{careers:Career[];companies:Company[];industries:Industry[];insights:Insight[];opportunities:Opportunity[]}
export function groupSearch(query:string,collections:SearchCollections):Record<SearchKind,SearchResult[]>{
  const q=query.trim().toLowerCase();const empty:Record<SearchKind,SearchResult[]>={Careers:[],Companies:[],Industries:[],Insights:[],Opportunities:[]};if(q.length<2)return empty;
  const found=searchMatcher(query);const matches=(title:string,description:string,tags:string[])=>found([title,description,...tags].join(' '));
  empty.Careers=collections.careers.filter(x=>matches(x.title,x.summary,x.tags)).slice(0,4).map(x=>({kind:'Careers',title:x.title,description:x.summary,href:`/careers/${x.slug}`,tags:x.tags}));
  empty.Companies=collections.companies.filter(x=>matches(x.name,x.shortDescription,x.tags)).slice(0,4).map(x=>({kind:'Companies',title:x.name,description:x.shortDescription,href:`/companies/${x.slug}`,tags:x.tags}));
  empty.Industries=collections.industries.filter(x=>matches(x.name,x.summary,x.tags)).slice(0,4).map(x=>({kind:'Industries',title:x.name,description:x.summary,href:`/industries/${x.slug}`,tags:x.tags}));
  empty.Insights=collections.insights.filter(x=>matches(x.title,x.standfirst,x.tags)).slice(0,4).map(x=>({kind:'Insights',title:x.title,description:x.standfirst,href:`/insights/${x.slug}`,tags:x.tags}));
  const exactLocations: SearchResult[] = [];
  const otherOpportunities: SearchResult[] = [];
  for (const x of collections.opportunities) {
    if (!isCurrentPublicOpportunity(x)) continue;
    const countries = opportunityCountries(x);
    const locations = [
      x.locationDisplayText ?? '',
      ...x.locations,
      ...countries.map(locationLabel),
      ...(x.locationDetails ?? []).flatMap(({ city, country, region }) => [city ?? '', country, region]),
    ];
    const exact = locationMatches(q, countries) || locationMatches(q.replaceAll('.', ''), countries) ||
      locations.some(value => value.trim().toLowerCase() === q);
    if (exact || matches(x.title, `${x.companyName} ${x.summary}`, [...x.tags, ...locations])) {
      const results = exact ? exactLocations : otherOpportunities;
      if (results.length < 4)
        results.push({kind:'Opportunities',title:x.title,description:x.summary,href:`/opportunities/${x.slug}`,tags:x.tags});
    }
    if (exactLocations.length === 4) break;
  }
  empty.Opportunities = [...exactLocations, ...otherOpportunities].slice(0, 4);
  return empty;
}
