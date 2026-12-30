'use client';
import { useSyncExternalStore } from 'react';
import { lastTrackerHref } from '@/lib/tracker-query';
import { usePublicOpportunities } from '@/components/opportunities/OpportunityDataProvider';
import {RequirementNotes} from './RequirementNotes';
import { opportunityRoleCategory } from '@/lib/opportunities/role-category';
import { RoleCategoryLabel } from './RoleCategoryLabel';
import { AppLink as Link } from '@/components/shared/AppLink';
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  ExternalLink,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import type { Opportunity } from '@/data/types';
import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { opportunityStatus } from '@/lib/filters';
import { OpportunityCard } from './OpportunityCard';
import { CareerCard } from '@/components/careers/CareerCard';
import { CompanyCard } from '@/components/companies/CompanyCard';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { DetailHeroFooter } from '@/components/shared/DetailHeroFooter';
import { SaveButton } from '@/components/saved/SaveButton';
import { isPublicOpportunity } from '@/lib/opportunities/discovery';
import {
  canApplyToOpportunity,
  formatOpportunityDeadline,
  formatOpportunityLocations,
  isVerifiedOpportunity,
  opportunityCollectionLabel,
  opportunityRecordLabel,
  opportunityStatusClass,
} from '@/lib/opportunity-presentation';
import {
  relatedCareersFor,
  relatedOpportunitiesFor,
} from '@/lib/opportunities/related';
const subscribeNever = () => () => {};
export function OpportunityDetail({
  opportunity,
}: {
  opportunity: Opportunity;
}) {
  const opportunitiesV2 = usePublicOpportunities();
  // Return to the filters, sort and page the student left, not a blank list.
  const trackerHref = useSyncExternalStore(
    subscribeNever,
    lastTrackerHref,
    () => '/opportunities',
  );
  const status = opportunityStatus(opportunity),
    similar = relatedOpportunitiesFor(opportunity, opportunitiesV2).map(
      ({ item }) => item,
    ),
    careers = relatedCareersFor(opportunity, careersV2).map(({ item }) => item),
    company = opportunity.companyId
      ? companies.find((item) => item.id === opportunity.companyId)
      : undefined;
  const warning = opportunity.recordKind === 'public' && opportunity.sourceAvailability === 'warning';
  const verified = isVerifiedOpportunity(opportunity);
  const canApply = canApplyToOpportunity(opportunity);
  const statusClass = opportunityStatusClass(status);
  return (
    <>
      <section className="detail-hero opportunity-detail-hero">
        <Link href={trackerHref}>
          <ArrowLeft />
          Back to Tracker
        </Link>
        <div className="opportunity-detail-status">
          <span className={opportunity.isDemo ? 'demo-flag' : 'record-flag'}>{opportunityRecordLabel(opportunity)}</span>
          <span
            className={`status status--${statusClass}`}
          >
            <Clock3 />
            {status}
          </span>
        </div>
        <p className="eyebrow">
          {opportunity.opportunityType} · {opportunity.companyName}
        </p>
        <h1>{opportunity.title}</h1>
        <RoleCategoryLabel category={opportunityRoleCategory(opportunity)} />
        <p>{opportunity.summary}</p>
        {warning && <p className="verification-warning">We couldn’t confirm that applications are still open. Check the employer’s listing before applying.</p>}
        <DetailHeroFooter tags={opportunity.stemFields} label="Accepted STEM fields">{isPublicOpportunity(opportunity) && <SaveButton type="opportunity" id={opportunity.id} title={opportunity.title} snapshot={{ title: opportunity.title, companyName: opportunity.companyName, slug: opportunity.slug }} />}</DetailHeroFooter>
      </section>
      <section className="opportunity-detail-layout">
        <div className="detail-content">
          {(opportunity.isDemo || !verified) && <div className="trust-notice">
            <ShieldCheck />
            <div>
              <b>{opportunity.isDemo ? 'This is demo data' : 'This record needs verification'}</b>
              <p>{opportunity.isDemo
                ? 'This example helps you explore the information a programme may provide. It is not a live vacancy; confirm any real programme directly with the employer.'
                : 'STEMTRACK has not verified this record against an official source. No application action is shown until that check is complete.'}</p>
              <Link href="/methodology">
                How STEMTRACK handles opportunity data
              </Link>
            </div>
          </div>}
          <section>
            <p className="eyebrow">THE OPPORTUNITY</p>
            <h2>What the programme involves</h2>
            <p>{opportunity.description}</p>
            <ul className="task-list">
              {opportunity.programmeDetails.map((item) => (
                <li key={item}>
                  <CheckCircle2 />
                  {item}
                </li>
              ))}
            </ul>
          </section>
          <section>
            <p className="eyebrow">ELIGIBILITY</p>
            <h2>Who this programme is for</h2>
            <div className="eligibility-grid">
              <div>
                <span>Study level</span>
                <b>{opportunity.educationStages.join(' · ')}</b>
              </div>
              {opportunity.undergraduateYears.length > 0 && (
                <div>
                  <span>Undergraduate year</span>
                  <b>{opportunity.undergraduateYears.join(' · ')}</b>
                </div>
              )}
              <div>
                <span>Accepted STEM fields</span>
                <b>{opportunity.stemFields.join(' · ')}</b>
              </div>
            </div>
            {opportunity.eligibilityNotes?.length ? <div className="opportunity-notes"><h3>Requirements</h3><RequirementNotes notes={opportunity.eligibilityNotes}/></div> : null}
            {opportunity.languageRequirements?.length ? <div className="opportunity-notes"><h3>Language</h3><ul>{opportunity.languageRequirements.map((requirement) => <li key={requirement}>{requirement}</li>)}</ul></div> : null}
            {opportunity.visaNotes ? <div className="opportunity-notes"><h3>Right to work &amp; sponsorship</h3><p>{opportunity.visaNotes}</p></div> : null}
          </section>
          <section>
            <p className="eyebrow">APPLICATION INFORMATION</p>
            <h2>{verified ? 'Apply directly with the employer' : 'Verify before you act'}</h2>
            <p>{opportunity.isDemo
              ? 'No real application link is provided for this demo record. A verified live record can display its official source, reviewed date, deadline and external application route here.'
              : warning
                ? 'The latest checks were inconclusive. Use the official listing to confirm availability.'
              : verified
                ? 'STEMTRACK has checked this opportunity against the official source. Review the employer’s listing before applying.'
                : 'This record does not yet have a verified application route. Check the official source before taking action.'}</p>
            {verified && opportunity.sourceUrl && <a className="text-link external-source-link" href={opportunity.sourceUrl} target="_blank" rel="noopener noreferrer">View official listing <ExternalLink /></a>}
          </section>
        </div>
        <aside className="detail-aside">
          <p className="eyebrow">AT A GLANCE</p>
          <dl>
            <dt>Company</dt>
            <dd>{opportunity.companyName}</dd>
            <dt>Location</dt>
            <dd>
              <MapPin />
              {formatOpportunityLocations(opportunity)}
            </dd>
            <dt>Format</dt>
            <dd>{opportunity.workFormat ?? 'Not stated'}</dd>
            <dt>Deadline</dt>
            <dd>{formatOpportunityDeadline(opportunity)}</dd>
            {opportunity.startDateText && <><dt>Starts</dt><dd>{opportunity.startDateText}</dd></>}
            {opportunity.durationText && <><dt>Duration</dt><dd>{opportunity.durationText}</dd></>}
            <dt>Pay</dt><dd>{opportunity.paidStatus === 'Unknown' ? 'Not stated' : opportunity.paidStatus}{opportunity.salaryText ? ` · ${opportunity.salaryText}` : ''}</dd>
            {(opportunity.sourcePostedDate ?? opportunity.dateAdded) && (
              <>
                <dt>{opportunity.sourcePostedDate ? 'Posted by employer' : 'Added to STEMTRACK'}</dt>
                <dd>
                  <time dateTime={opportunity.sourcePostedDate ?? opportunity.dateAdded}>
                    {new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' })
                      .format(new Date(opportunity.sourcePostedDate ?? opportunity.dateAdded))}
                  </time>
                </dd>
              </>
            )}
            <dt>Last reviewed</dt>
            <dd>
              {opportunity.lastVerified
                ? new Date(
                    `${opportunity.lastVerified}T12:00:00`,
                  ).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })
                : 'Not recorded'}
            </dd>
          </dl>
          {canApply && status !== 'Closed' && status !== 'Needs verification' && (
            <a
              className="btn"
              href={opportunity.applicationUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Apply on employer site
              <ExternalLink />
            </a>
          )}
        </aside>
      </section>
      {similar.length > 0 && (
        <section className="experience-section">
          <SectionHeading
            eyebrow={opportunityCollectionLabel(similar)}
            title="Related opportunities"
          />
          <div className="stacked-results">
            {similar.map((item) => (
              <OpportunityCard key={item.id} opportunity={item} />
            ))}
          </div>
        </section>
      )}
      {company && (
        <section className="experience-section">
          <SectionHeading
            eyebrow="RELATED COMPANY"
            title="Understand the employer"
          />
          <div className="company-grid">
            <CompanyCard company={company} />
          </div>
        </section>
      )}
      {careers.length > 0 && (
        <section className="experience-section">
          <SectionHeading
            eyebrow="RELATED CAREER PATHS"
            title="See where this experience could lead"
          />
          <div className="career-grid">
            {careers.map((item) => (
              <CareerCard key={item.id} career={item} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
