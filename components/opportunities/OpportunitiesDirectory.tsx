'use client';
import { useEffect, useMemo, useState } from 'react';
import { AppLink as Link } from '@/components/shared/AppLink';
import { useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { opportunitiesV2 } from '@/data/opportunities';
import { emptyOpportunityFilters, filterOpportunities, filtersFromSearchParams, filtersToSearchParams, sortOpportunities, type OpportunityFilters as FilterState, type OpportunitySort } from '@/lib/filters';
import { OpportunityCard } from './OpportunityCard';
import { OpportunityFilters } from './OpportunityFilters';
import { useStoredPreferences } from '@/hooks/use-preferences';

export function OpportunitiesDirectory(){
  const searchParams=useSearchParams(),preferences=useStoredPreferences(),initial=filtersFromSearchParams(new URLSearchParams(searchParams.toString()));
  const [filters,setFilters]=useState<FilterState>(initial);
  const [sort,setSort]=useState<OpportunitySort>(()=>(searchParams.get('sort') as OpportunitySort)||'relevance');
  const [drawer,setDrawer]=useState(false);
  const results=useMemo(()=>sortOpportunities(filterOpportunities(opportunitiesV2,filters),sort,preferences??undefined),[filters,sort,preferences]);
  useEffect(()=>{const query=filtersToSearchParams(filters,sort).toString();window.history.replaceState({},'',query?`/opportunities?${query}`:'/opportunities');},[filters,sort]);
  const update=(key:keyof FilterState,value:string)=>setFilters(current=>({...current,[key]:value}));
  const clear=()=>setFilters(emptyOpportunityFilters);
  const active=Object.entries(filters).filter(([,value])=>value);
  return <>
    <section className="pagehero opportunity-hero"><p className="eyebrow">STEMTRACK OPPORTUNITIES</p><h1>Find the next step that fits.</h1><p>Search structured demo opportunities by your background, interests and location. Confirm every programme with its source before acting.</p><Link className="method-link" href="/methodology">How STEMTRACK handles opportunity data</Link></section>
    <section className="opportunity-toolbar"><label className="directory-search"><Search/><span className="sr-only">Search opportunities</span><input value={filters.keyword} onChange={event=>update('keyword',event.target.value)} placeholder="Search title, company, field or keyword"/></label><div><b>{results.length} opportunities</b><label>Sort<span className="sr-only"> opportunities</span><select value={sort} onChange={event=>setSort(event.target.value as OpportunitySort)}><option value="relevance">Most relevant</option><option value="deadline">Deadline soonest</option><option value="recent">Recently added</option></select></label><button className="filter-toggle" onClick={()=>setDrawer(true)}><SlidersHorizontal/> Filters {active.length>0&&<span>{active.length}</span>}</button></div></section>
    <section className="opportunity-layout"><OpportunityFilters items={opportunitiesV2} filters={filters} onChange={update} onClear={clear}/><div className="opportunity-results">{active.length>0&&<div className="active-filter-list active-filter-list--bar">{active.map(([key,value])=><button key={key} onClick={()=>update(key as keyof FilterState,'')}>{value}<X/></button>)}<button onClick={clear}>Clear all</button></div>}{results.map(item=><OpportunityCard key={item.id} opportunity={item}/>)}{results.length===0&&<div className="empty"><h3>No exact matches</h3><p>Try removing a filter or broadening your search.</p><button className="btn" onClick={clear}>Clear filters</button></div>}</div></section>
    {drawer&&<dialog open className="filter-drawer" aria-label="Opportunity filters"><button className="filter-drawer__close" onClick={()=>setDrawer(false)} aria-label="Close filters"><X/></button><OpportunityFilters items={opportunitiesV2} filters={filters} onChange={update} onClear={clear}/><button className="btn filter-drawer__apply" onClick={()=>setDrawer(false)}>Show {results.length} opportunities</button></dialog>}
  </>;
}
