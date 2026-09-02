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
import { Tag } from '@/components/shared/Tag';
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
  return (
    <>
      <section className="detail-hero opportunity-detail-hero">
        <Link href="/opportunities">
          <ArrowLeft />
          Back to opportunities
        </Link>
        <div className="opportunity-detail-status">
          <span className="demo-flag">DEMO OPPORTUNITY</span>
          <span
            className={`status status--${status.toLowerCase().replace(' ', '-')}`}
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
        <div className="tag-row">
          {opportunity.stemFields.map((item) => (
            <Tag key={item}>{item}</Tag>
          ))}
        </div>
      </section>
      <section className="opportunity-detail-layout">
        <div className="detail-content">
          <div className="trust-notice">
            <ShieldCheck />
            <div>
              <b>This is demo data</b>
              <p>
                This example helps you explore the information a programme may
                provide. It is not a live vacancy; confirm any real programme
                directly with the employer.
              </p>
              <Link href="/methodology">
                How STEMTRACK handles opportunity data
              </Link>
            </div>
          </div>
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
            <h2>Who this sample is designed for</h2>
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
          </section>
          <section>
            <p className="eyebrow">APPLICATION INFORMATION</p>
            <h2>Verify before you act</h2>
            <p>
              No real application link is provided for this demo record. A live
              record would display its employer source, verified date, deadline
              and external application route here.
            </p>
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
              {opportunity.locations.join(' · ')}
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
          {opportunity.applicationUrl && !opportunity.isDemo && (
            <a
              className="btn"
              href={opportunity.applicationUrl}
              target="_blank"
              rel="noreferrer"
            >
              Apply externally
              <ExternalLink />
            </a>
          )}
        </aside>
      </section>
      {similar.length > 0 && (
        <section className="experience-section">
          <SectionHeading
            eyebrow="SIMILAR OPPORTUNITIES"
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
