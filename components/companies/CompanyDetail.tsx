import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import type { Company } from '@/data/types';
import { companies } from '@/data/companies';
import { careersV2 } from '@/data/careers';
import { industriesV2 } from '@/data/industries';
import { opportunitiesV2 } from '@/data/opportunities';
import { CompanyCard } from './CompanyCard';
import { CareerCard } from '@/components/careers/CareerCard';
import { IndustryCard } from '@/components/industries/IndustryCard';
import { OpportunityCard } from '@/components/opportunities/OpportunityCard';
import { Tag } from '@/components/shared/Tag';
import { DetailHeroFooter } from '@/components/shared/DetailHeroFooter';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { SaveButton } from '@/components/saved/SaveButton';
import { opportunityCollectionLabel } from '@/lib/opportunity-presentation';
export function CompanyDetail({ company }: { company: Company }) {
  const careers = careersV2
      .filter(
        (c) =>
          c.exampleCompanyIds.includes(company.id) ||
          c.industries.some((industry) =>
            company.industries.includes(industry),
          ),
      )
      .slice(0, 3),
    industries = industriesV2
      .filter((i) => company.industries.includes(i.name))
      .slice(0, 3),
    opportunities = opportunitiesV2
      .filter(
        (o) =>
          o.companyId === company.id ||
          o.industries.some((i) => company.industries.includes(i)),
      )
      .slice(0, 3),
    similar = companies
      .filter(
        (c) =>
          c.id !== company.id &&
          c.industries.some((i) => company.industries.includes(i)),
      )
      .slice(0, 3);
  return (
    <>
      <section className="detail-hero company-detail-hero">
        <Link href="/companies">
          <ArrowLeft />
          Back to companies
        </Link>
        <div className="company-detail-heading">
          <div>
            <p className="eyebrow">{company.companyType}</p>
            <h1>{company.name}</h1>
            <p>{company.shortDescription}</p>
          </div>
        </div>
        <DetailHeroFooter tags={company.industries} label="Related industries">
          <SaveButton type="company" id={company.id} title={company.name} />
        </DetailHeroFooter>
      </section>
      <section className="company-profile">
        <div className="detail-content">
          <section>
            <p className="eyebrow">OVERVIEW</p>
            <h2>What the organisation does</h2>
            <p>{company.shortDescription}</p>
            <p>Relevant work spans {company.careerFunctions.slice(0, 4).join(', ')} across {company.industries.join(', ')}.</p>
          </section>
          <section>
            <p className="eyebrow">STEM RELEVANCE</p>
            <h2>Where your background may connect</h2>
            <div className="profile-columns">
              <div>
                <h3>STEM fields</h3>
                {company.stemFields.map((item) => (
                  <Tag key={item}>{item}</Tag>
                ))}
              </div>
              <div>
                <h3>Career functions</h3>
                {company.careerFunctions.map((item) => (
                  <Tag key={item}>{item}</Tag>
                ))}
              </div>
            </div>
          </section>
          <section>
            <p className="eyebrow">FOOTPRINT</p>
            <h2>Where it operates</h2>
            <p>{company.locations.join(' · ')}</p>
            {company.locationDetails?.length ? <ul className="compact-location-list">{company.locationDetails.map((location) => <li key={`${location.city}-${location.country}`}>{[location.city, location.country].filter(Boolean).join(', ')}</li>)}</ul> : null}
          </section>
        </div>
        <aside className="detail-aside">
          <p className="eyebrow">EMPLOYER PROFILE</p>
          <dl>
            <dt>Headquarters</dt>
            <dd>{company.headquarters}</dd>
            <dt>Organisation type</dt>
            <dd>{company.companyType}</dd>
            <dt>Student pathways</dt>
            <dd>Confirm directly with the employer</dd>
          </dl>
          {company.website && company.websiteVerified && (
            <a
              className="btn"
              href={company.website}
              target="_blank"
              rel="noopener noreferrer"
            >
              Company website
              <ExternalLink />
            </a>
          )}
        </aside>
      </section>
      {careers.length > 0 && (
        <section className="experience-section">
          <SectionHeading
            eyebrow="EDITORIAL CONNECTIONS"
            title="Career directions to explore"
            description="These directions reflect related STEM work, not verified current hiring."
          />
          <div className="career-grid">
            {careers.map((item) => (
              <CareerCard key={item.id} career={item} />
            ))}
          </div>
        </section>
      )}
      {industries.length > 0 && (
        <section className="experience-section">
          <SectionHeading
            eyebrow="RELATED INDUSTRIES"
            title="The wider landscape"
          />
          <div className="industry-mini-grid">
            {industries.map((item, index) => (
              <IndustryCard key={item.id} industry={item} index={index} />
            ))}
          </div>
        </section>
      )}
      {opportunities.length > 0 && (
        <section className="experience-section">
          <SectionHeading
            eyebrow={opportunityCollectionLabel(opportunities)}
            title="Programmes related to this organisation"
            description={opportunities.every((item) => item.isDemo) ? 'Sample records for exploration; confirm current availability with the provider.' : 'Related records for exploration; confirm current availability with the official employer source.'}
          />
          <div className="stacked-results">
            {opportunities.map((item) => (
              <OpportunityCard key={item.id} opportunity={item} />
            ))}
          </div>
        </section>
      )}
      <section className="experience-section">
        <SectionHeading
          eyebrow="SIMILAR EMPLOYERS"
          title="Keep investigating"
        />
        <div className="company-grid">
          {similar.map((item) => (
            <CompanyCard key={item.id} company={item} />
          ))}
        </div>
      </section>
    </>
  );
}
