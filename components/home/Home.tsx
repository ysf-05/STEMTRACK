import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowRight } from 'lucide-react';
import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { industriesV2 } from '@/data/industries';
import { insightsV2 } from '@/data/insights';
import type { PublicOpportunity } from '@/data/types';
import { stemFields, workStyles } from '@/data/taxonomies';
import { GlobalSearch } from '@/components/search/GlobalSearch';
import { OpportunityCard } from '@/components/opportunities/OpportunityCard';
import { IndustryCard } from '@/components/industries/IndustryCard';
import { CompanyCard } from '@/components/companies/CompanyCard';
import { InsightFeature } from '@/components/insights/InsightFeature';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { opportunityCollectionLabel } from '@/lib/opportunity-presentation';
import { selectHomepageOpportunities } from '@/lib/home-opportunities';
export function Home({ opportunitiesV2 }: { opportunitiesV2: PublicOpportunity[] }) {
  const feature = insightsV2.find((item) => item.featured) ?? insightsV2[0];
  const featuredOpportunities = selectHomepageOpportunities(opportunitiesV2);
  const sampleOpportunities = featuredOpportunities.length > 0 && featuredOpportunities.every((item) => item.isDemo);
  return (
    <>
      <section className="home-hero">
        <p className="eyebrow">STEM CAREER INTELLIGENCE</p>
        <h1>
          Discover where
          <br />
          <i>STEM can take you.</i>
        </h1>
        <p className="lede">
          Explore careers, companies and potential opportunities through the
          background, work and industries that matter to you.
        </p>
        <div className="hero-actions">
          <Link className="btn btn--large" href="/personalise">
            Find my path
            <ArrowRight />
          </Link>
          <Link href="/opportunities">Browse opportunities</Link>
        </div>
        <GlobalSearch trigger="hero" />
        <div className="home-stats">
          <span>
            <b>{careersV2.length}</b> career paths
          </span>
          <span>
            <b>{companies.length}</b> employers mapped
          </span>
          <span>
            <b>{industriesV2.length}</b> industries explored
          </span>
        </div>
      </section>
      <section className="matcher-cta">
        <div>
          <p className="eyebrow">PERSONALISE STEMTRACK</p>
          <h2>Build a track around how you think.</h2>
          <p>
            Tell us what you study, how you like to work and what interests you.
            Your choices stay on this device.
          </p>
        </div>
        <Link className="btn btn--lime" href="/personalise">
          Create My Track
          <ArrowRight />
        </Link>
      </section>
      <section className="experience-section home-fields">
        <SectionHeading
          eyebrow="START WITH WHAT YOU KNOW"
          title="Explore by STEM field"
        />
        <div className="home-field-grid">
          {stemFields.map((field, index) => (
            <Link
              href={`/careers?field=${encodeURIComponent(field)}`}
              key={field}
            >
              <small>{String(index + 1).padStart(2, '0')}</small>
              <b>{field}</b>
              <ArrowRight />
            </Link>
          ))}
        </div>
      </section>
      <section className="experience-section home-opportunities">
        <SectionHeading
          eyebrow={opportunityCollectionLabel(featuredOpportunities)}
          title={sampleOpportunities ? 'Explore possible next steps' : 'Explore current opportunities'}
          description={sampleOpportunities ? 'Use these clearly labelled examples to learn what to look for in a real programme.' : 'Review programme details, then confirm them with the official employer source.'}
          href="/opportunities"
        />
        <div className="stacked-results">
          {featuredOpportunities.map((item) => (
              <OpportunityCard key={item.id} opportunity={item} />
            ))}
        </div>
      </section>
      <section className="career-teaser">
        <div>
          <p className="eyebrow">CAREER EXPLORER</p>
          <h2>Start with what you study—then how you like to work.</h2>
          <p>
            A STEM subject can lead into research, engineering, strategy, care,
            product development, communication and regulation.
          </p>
          <Link href="/careers">
            Explore career directions
            <ArrowRight />
          </Link>
        </div>
        <div>
          {workStyles.map((style, index) => (
            <Link
              key={style}
              href={`/careers?work=${encodeURIComponent(style)}`}
            >
              <small>{String(index + 1).padStart(2, '0')}</small>
              {style}
            </Link>
          ))}
        </div>
      </section>
      <section className="experience-section">
        <SectionHeading
          eyebrow="INDUSTRY LANDSCAPE"
          title="See where STEM shapes the economy"
          href="/industries"
        />
        <div className="industry-mini-grid">
          {industriesV2.slice(0, 4).map((item, index) => (
            <IndustryCard key={item.id} industry={item} index={index} />
          ))}
        </div>
      </section>
      <section className="experience-section home-employers">
        <SectionHeading
          eyebrow="FEATURED EMPLOYERS"
          title="Companies building what’s next"
          href="/companies"
        />
        <div className="featured-company-rail">
          {companies
            .filter((item) => item.featured)
            .slice(0, 4)
            .map((item) => (
              <CompanyCard key={item.id} company={item} featured />
            ))}
        </div>
      </section>
      <section className="home-editorial">
        <InsightFeature insight={feature} />
        <div>
          <p className="eyebrow">LATEST FROM INSIGHTS</p>
          {insightsV2
            .filter((item) => item.id !== feature.id)
            .slice(0, 3)
            .map((item) => (
              <Link key={item.id} href={`/insights/${item.slug}`}>
                <span>{item.category}</span>
                <b>{item.title}</b>
                <ArrowRight />
              </Link>
            ))}
        </div>
      </section>
      <section className="final-cta">
        <p className="eyebrow">YOUR NEXT DIRECTION</p>
        <h2>Build a clearer map of what fits.</h2>
        <Link className="btn btn--lime" href="/personalise">
          Find my path
          <ArrowRight />
        </Link>
      </section>
    </>
  );
}
