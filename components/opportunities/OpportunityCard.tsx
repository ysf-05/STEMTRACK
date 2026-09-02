import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowRight, Clock3, MapPin } from 'lucide-react';
import type { Opportunity } from '@/data/types';
import { opportunityStatus } from '@/lib/filters';

export function OpportunityCard({opportunity}:{opportunity:Opportunity}){
  const status=opportunityStatus(opportunity);
  return <article className="opportunity-card">
    <div className="opportunity-card__top"><span className="entity-label">{opportunity.opportunityType}</span><span className={`status status--${status.toLowerCase().replace(' ','-')}`}><Clock3/> {status}</span></div>
    <div><p className="company-line">{opportunity.companyName}</p><h3>{opportunity.title}</h3><p>{opportunity.summary}</p></div>
    <div className="opportunity-facts"><span><MapPin/> {opportunity.locations.join(' · ')}</span><span>{opportunity.workFormat}</span><span>{opportunity.educationStages.join(' · ')}</span></div>
    <div className="tags">{opportunity.stemFields.slice(0,3).map(field=><span key={field}>{field}</span>)}</div>
    <div className="opportunity-card__foot"><span className="demo-flag">Demo opportunity</span><Link href={`/opportunities/${opportunity.slug}`}>Review details <ArrowRight/></Link></div>
  </article>;
}
