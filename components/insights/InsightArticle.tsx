'use client';
import { usePublicOpportunities } from '@/components/opportunities/OpportunityDataProvider';
import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Insight } from '@/data/types';
import { careersV2 } from '@/data/careers';
import { industriesV2 } from '@/data/industries';
import { companies } from '@/data/companies';
import { CareerCard } from '@/components/careers/CareerCard';
import { IndustryCard } from '@/components/industries/IndustryCard';
import { OpportunityCard } from '@/components/opportunities/OpportunityCard';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { SaveButton } from '@/components/saved/SaveButton';
import { isCurrentPublicOpportunity } from '@/lib/opportunities/discovery';
import { opportunityCollectionLabel } from '@/lib/opportunity-presentation';

export function InsightArticle({ insight }: { insight: Insight }) {
  const opportunitiesV2 = usePublicOpportunities();
  const careers = careersV2.filter((item) => insight.relatedCareerIds.includes(item.id));
  const industries = industriesV2.filter((item) => insight.relatedIndustryIds.includes(item.id));
  const employers = companies.filter((item) => insight.relatedCompanyIds.includes(item.id));
  const opportunities = opportunitiesV2.filter((item) => isCurrentPublicOpportunity(item) && insight.relatedOpportunityIds.includes(item.id));

  return <>
    <article className="article">
      <header>
        <Link href="/insights"><ArrowLeft />Back to Insights</Link>
        <p className="eyebrow">{insight.category}</p>
        <h1>{insight.title}</h1>
        <p className="standfirst">{insight.standfirst}</p>
        <div className="article-meta">
          <span><time dateTime={insight.publishedDate}>{new Date(`${insight.publishedDate}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</time> · {insight.readingTime} minute read</span>
          <div className="article-actions"><SaveButton type="insight" id={insight.id} title={insight.title} /></div>
        </div>
      </header>
      <div className="article-body">
        {insight.bodySections.map((section) => <section key={section.heading}><h2>{section.heading}</h2>{section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}{section.callout && <blockquote>{section.callout}</blockquote>}</section>)}
      </div>
    </article>
    {careers.length > 0 && <section className="experience-section related-content"><SectionHeading eyebrow="RELATED CAREERS" title="Explore the work" /><div className="career-grid">{careers.slice(0, 3).map((item) => <CareerCard key={item.id} career={item} />)}</div></section>}
    {industries.length > 0 && <section className="experience-section related-content"><SectionHeading eyebrow="RELATED INDUSTRIES" title="See the landscape" /><div className="industry-mini-grid">{industries.slice(0, 3).map((item, index) => <IndustryCard key={item.id} industry={item} index={index} />)}</div></section>}
    {employers.length > 0 && <section className="experience-section"><SectionHeading eyebrow="EDITORIAL CONNECTIONS" title="Employers to investigate" description="Organisations connected to this topic for further research—not evidence of current hiring." /><div className="employer-strip">{employers.map((company) => <Link key={company.id} href={`/companies/${company.slug}`}><b>{company.name}</b><span>{company.shortDescription}</span><ArrowRight /></Link>)}</div></section>}
    {opportunities.length > 0 && <section className="experience-section"><SectionHeading eyebrow={opportunityCollectionLabel(opportunities)} title="Related programmes" /><div className="stacked-results">{opportunities.map((item) => <OpportunityCard key={item.id} opportunity={item} />)}</div></section>}
  </>;
}
