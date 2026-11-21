'use client';
import { useMemo, useState } from 'react';
import { AppLink as Link } from '@/components/shared/AppLink';
import { Search, ArrowRight } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { industriesV2 } from '@/data/industries';
import { insightsV2 } from '@/data/insights';
import { usePublicOpportunities } from '@/components/opportunities/OpportunityDataProvider';
import { groupSearch, type SearchKind } from '@/lib/search';

export function GlobalSearch({trigger='icon'}:{trigger?:'icon'|'hero'}){
  const opportunitiesV2 = usePublicOpportunities();
  const [open,setOpen]=useState(false),[query,setQuery]=useState('');
  const groups=useMemo(()=>groupSearch(query,{careers:careersV2,companies,industries:industriesV2,insights:insightsV2,opportunities:opportunitiesV2}),[query,opportunitiesV2]);
  const total=Object.values(groups).flat().length;
  return <Dialog open={open} onOpenChange={value=>{setOpen(value);if(!value)setQuery('')}}><DialogTrigger className={trigger==='hero'?'search-trigger':'icon-button'} aria-label="Open global search">{trigger==='hero'?<><Search/> Search careers, companies, industries or opportunities… <kbd>⌘ K</kbd></>:<Search/>}</DialogTrigger><DialogContent className="global-search" showCloseButton><DialogTitle className="eyebrow">STEMTRACK SEARCH</DialogTitle><DialogDescription>Search across the connected STEMTRACK map.</DialogDescription><label className="global-search__input"><Search/><span className="sr-only">Search STEMTRACK</span><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Try Chemistry, UAE or semiconductors"/></label>{query.length>1&&<div className="search-groups">{(Object.keys(groups) as SearchKind[]).map(kind=>groups[kind].length>0&&<section key={kind}><p className="eyebrow">{kind==='Opportunities'?'Tracker':kind==='Careers'?'Career pathways':kind}</p>{groups[kind].map(item=><Link key={item.href} href={item.href} onClick={()=>setOpen(false)}><span><b>{item.title}</b><small>{item.description}</small></span><ArrowRight/></Link>)}</section>)}{total===0&&<p className="search-empty">No results. Try a broader subject, industry or location.</p>}</div>}</DialogContent></Dialog>;
}
