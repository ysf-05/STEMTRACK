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
import { opportunitiesV2 } from '@/data/opportunities';
import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { opportunityStatus } from '@/lib/filters';
import { OpportunityCard } from './OpportunityCard';
import { CareerCard } from '@/components/careers/CareerCard';
import { CompanyCard } from '@/components/companies/CompanyCard';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { DetailHeroFooter } from '@/components/shared/DetailHeroFooter';
import {
  canApplyToOpportunity,
  formatOpportunityLocations,
  isVerifiedOpportunity,
  opportunityCollectionLabel,
  opportunityRecordLabel,
  opportunityStatusClass,
} from '@/lib/opportunity-presentation';
export function OpportunityDetail({
  opportunity,
}: {
  opportunity: Opportunity;
}) {
  const status = opportunityStatus(opportunity),
    similar = opportunitiesV2
      .filter(
        (item) =>
          item.id !== opportunity.id &&
          item.stemFields.some((field) =>
            opportunity.stemFields.includes(field),
          ),
      )
      .slice(0, 3),
    careers = careersV2
      .filter(
        (career) =>
          career.stemFields.some((field) =>
            opportunity.stemFields.includes(field),
          ) &&
          career.industries.some((industry) =>
            opportunity.industries.includes(industry),
          ),
      )
      .slice(0, 3),
    company = opportunity.companyId
      ? companies.find((item) => item.id === opportunity.companyId)
      : undefined;
  const verified = isVerifiedOpportunity(opportunity);
  const canApply = canApplyToOpportunity(opportunity);
  const statusClass = opportunityStatusClass(status);
  return (
    <>
      <section className="detail-hero opportunity-detail-hero">
        <Link href="/opportunities">
          <ArrowLeft />
          Back to opportunities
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
        <p>{opportunity.summary}</p>
        <DetailHeroFooter tags={opportunity.stemFields} label="Accepted STEM fields" />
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
            {opportunity.eligibilityNotes?.length ? <div className="opportunity-notes"><h3>Eligibility notes</h3><ul>{opportunity.eligibilityNotes.map((note) => <li key={note}>{note}</li>)}</ul></div> : null}
            {opportunity.languageRequirements?.length ? <div className="opportunity-notes"><h3>Language requirements</h3><ul>{opportunity.languageRequirements.map((requirement) => <li key={requirement}>{requirement}</li>)}</ul></div> : null}
            {opportunity.visaNotes ? <div className="opportunity-notes"><h3>Visa information</h3><p>{opportunity.visaNotes}</p></div> : null}
          </section>
          <section>
            <p className="eyebrow">APPLICATION INFORMATION</p>
            <h2>{verified ? 'Use the official employer route' : 'Verify before you act'}</h2>
            <p>{opportunity.isDemo
              ? 'No real application link is provided for this demo record. A verified live record can display its official source, reviewed date, deadline and external application route here.'
              : verified
                ? 'This record has been checked against the official source shown below. Recheck its details on the employer site before applying.'
                : 'This record does not yet have a verified application route. Check the official source before taking action.'}</p>
            {verified && opportunity.sourceUrl && <a className="text-link external-source-link" href={opportunity.sourceUrl} target="_blank" rel="noopener noreferrer">Official opportunity source <ExternalLink /></a>}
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
            <dd>{opportunity.workFormat}</dd>
            <dt>Deadline</dt>
            <dd>
              {opportunity.deadline
                ? new Date(
                    `${opportunity.deadline}T12:00:00`,
                  ).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })
                : 'Rolling'}
            </dd>
            {opportunity.paidStatus && <><dt>Pay</dt><dd>{opportunity.paidStatus}{opportunity.salaryText ? ` · ${opportunity.salaryText}` : ''}</dd></>}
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
          {canApply && (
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
            title="Keep searching"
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
