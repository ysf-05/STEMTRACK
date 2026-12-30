import { opportunityRoleCategory } from '@/lib/opportunities/role-category';
import { RoleCategoryLabel } from './RoleCategoryLabel';
import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowRight, Clock3, MapPin } from 'lucide-react';
import type { Opportunity } from '@/data/types';
import { opportunityStatus } from '@/lib/filters';
import { formatOpportunityDeadline, formatOpportunityLocations, opportunityRecordLabel, opportunityStatusClass } from '@/lib/opportunity-presentation';
import { SaveButton } from '@/components/saved/SaveButton';
import { isPublicOpportunity } from '@/lib/opportunities/discovery';

export function OpportunityCard({opportunity,showDeadline=false}:{opportunity:Opportunity;showDeadline?:boolean}){
  const status=opportunityStatus(opportunity);
  const statusClass=opportunityStatusClass(status);
  return <article className={`opportunity-card opportunity-card--${statusClass}`}>
    <div className="opportunity-card__top"><span className="entity-label">{opportunity.opportunityType}</span><span className={`status status--${statusClass}`}><Clock3/> {status}</span></div>
    <div><p className="company-line">{opportunity.companyName}</p><h3>{opportunity.title}</h3><p>{opportunity.summary}</p></div>
    <div className="opportunity-facts"><span><MapPin/> {formatOpportunityLocations(opportunity)}</span><span>{opportunity.workFormat ?? 'Work format not stated'}</span><span>{opportunity.educationStages.join(' · ')}</span>{showDeadline && <span>Deadline — {formatOpportunityDeadline(opportunity)}</span>}<span>Pay — {opportunity.paidStatus === 'Unknown' ? 'Not stated' : opportunity.paidStatus}{opportunity.salaryText?` · ${opportunity.salaryText}`:''}</span></div>
    <div className="tags"><RoleCategoryLabel category={opportunityRoleCategory(opportunity)} />{opportunity.stemFields.slice(0,3).map(field=><span key={field}>{field}</span>)}</div>
    <div className="opportunity-card__foot"><span className={opportunity.isDemo?'demo-flag':'record-flag'}>{opportunityRecordLabel(opportunity)}</span><div className="opportunity-card__actions">{isPublicOpportunity(opportunity) && <SaveButton type="opportunity" id={opportunity.id} title={opportunity.title} snapshot={{ title: opportunity.title, companyName: opportunity.companyName, slug: opportunity.slug }} />}<Link href={`/opportunities/${opportunity.slug}`}>Review details <ArrowRight/></Link></div></div>
  </article>;
}
