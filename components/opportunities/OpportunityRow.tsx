import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowUpRight } from 'lucide-react';
import type { Opportunity } from '@/data/types';
import { SaveButton } from '@/components/saved/SaveButton';
import {
  canApplyToOpportunity,
  formatOpportunityLocations,
  formatOpportunityDeadline,
} from '@/lib/opportunity-presentation';
import { opportunityStatus } from '@/lib/filters';
import { isPublicOpportunity } from '@/lib/opportunities/discovery';
import { opportunityRecency } from '@/lib/opportunities/recency';
import { opportunityRoleCategory } from '@/lib/opportunities/role-category';
import { RoleCategoryLabel } from './RoleCategoryLabel';
import { opportunityFunction } from '@/lib/opportunities/career-function';

const stages: Record<string, string> = {
  'Graduate / Early Career': 'Graduate',
  'Master’s / Postgraduate': 'Master’s',
  'PhD / Doctoral': 'PhD',
};

export function OpportunityRow({
  opportunity,
  now,
  showDeadline = false,
  children,
}: {
  opportunity: Opportunity;
  now: Date;
  showDeadline?: boolean;
  children?: import('react').ReactNode;
}) {
  const {
    id,
    slug,
    title,
    companyName,
    opportunityType,
    educationStages,
    applicationUrl,
  } = opportunity;
  const age = opportunityRecency(opportunity, now);
  const category = opportunityRoleCategory(opportunity);
  const functionName = opportunityFunction(opportunity);
  const status = opportunityStatus(opportunity, now);
  const allowed = isPublicOpportunity(opportunity);
  const country = formatOpportunityLocations(opportunity);
  return (
    <article className="catalogue-row" data-role-category={category}>
      <div className="catalogue-row__employer">{companyName}</div>
      <div className="catalogue-row__role">
        <Link className="catalogue-row__target" href={`/opportunities/${slug}`}>
          {title}
        </Link>
        {category ? (
          <RoleCategoryLabel category={category} />
        ) : (
          functionName !== 'Other' && <small>{functionName}</small>
        )}
      </div>
      <div className="catalogue-row__location">
        <span>{country}</span>
        <small>{opportunityType}</small>
      </div>
      <span className="catalogue-row__eligibility">
        {educationStages.map((stage) => stages[stage] ?? stage).join(' · ')}
      </span>
      <div className="catalogue-row__date">
        {opportunity.recordKind === 'public' && opportunity.sourceAvailability === 'warning' && (
          <strong className="verification-warning">Opening unconfirmed</strong>
        )}
        {age && (
          <time dateTime={age.date} title={age.date}>
            {age.label}
          </time>
        )}
        {showDeadline && opportunity.deadline && (
          <small>Deadline · {formatOpportunityDeadline(opportunity)}</small>
        )}
        {['Closed', 'Needs verification'].includes(status) && (
          <small>{status}</small>
        )}
      </div>
      <div className="catalogue-row__actions">
        {allowed && <SaveButton type="opportunity" id={id} title={title} snapshot={{ title, companyName, slug }} />}
        {canApplyToOpportunity(opportunity) &&
          applicationUrl &&
          status !== 'Closed' &&
          status !== 'Needs verification' && (
            <a
              className="catalogue-apply"
              href={applicationUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Apply for ${title} (opens in a new tab)`}
            >
              Apply <ArrowUpRight aria-hidden="true" size={14} />
            </a>
          )}
      </div>
      {children}
    </article>
  );
}
