import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { Industry } from '@/data/types';
import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { insightsV2 } from '@/data/insights';
import type { PublicOpportunity } from '@/data/types';
import { CareerCard } from '@/components/careers/CareerCard';
import { OpportunityCard } from '@/components/opportunities/OpportunityCard';
import { InsightCard } from '@/components/insights/InsightCard';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { DetailHeroFooter } from '@/components/shared/DetailHeroFooter';
import { opportunityCollectionLabel } from '@/lib/opportunity-presentation';
import { industryOpportunitiesFor } from '@/lib/opportunities/discovery';

export function IndustryDetail({
  industry,
  opportunitiesV2,
}: {
  industry: Industry;
  opportunitiesV2: PublicOpportunity[];
}) {
  const careers = careersV2.filter(
    (career) =>
      industry.careerIds.includes(career.id) ||
      career.industries.includes(industry.name),
  );
  const employers = companies.filter((company) =>
    industry.companyIds.includes(company.id),
  );
  const opportunities = industryOpportunitiesFor(
    industry.name,
    opportunitiesV2,
  );
  const insights = insightsV2.filter((insight) =>
    industry.relatedInsightIds.includes(insight.id),
  );

  return (
    <>
      <section className="detail-hero industry-detail-hero">
        <Link href="/industries">
          <ArrowLeft />
          Back to industries
        </Link>
        <p className="eyebrow">INDUSTRY LANDSCAPE</p>
        <h1>{industry.name}</h1>
        <p>{industry.summary}</p>
        <DetailHeroFooter
          tags={industry.stemFields}
          label="Relevant STEM backgrounds"
        />
      </section>

      <section className="industry-overview">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h2>How the sector works</h2>
          <p>{industry.description}</p>
        </div>
        <blockquote>
          <span>Why it matters</span>
          {industry.whyItMatters}
        </blockquote>
      </section>

      {careers.length > 0 && (
        <section className="experience-section">
          <SectionHeading
            eyebrow="CAREER PATHWAYS"
            title="Careers in this industry"
          />
          <div className="career-grid">
            {careers.map((career) => (
              <CareerCard key={career.id} career={career} />
            ))}
          </div>
        </section>
      )}

      <section className="experience-section industry-depth-section">
        <SectionHeading
          eyebrow="INSIDE THE INDUSTRY"
          title="The major subsectors"
          description="Each part of the sector solves a different set of technical and practical problems."
        />
        <div className="subsector-grid subsector-grid--detailed">
          {industry.subsectors.map((subsector, index) => (
            <article className="subsector-card" key={subsector.name}>
              <small className="subsector-card__number">
                {String(index + 1).padStart(2, '0')}
              </small>
              <h3>{subsector.name}</h3>
              <p>{subsector.description}</p>
              <div className="subsector-card__examples">
                <span>Example work</span>
                <ul>
                  {subsector.exampleWork.map((example) => (
                    <li key={example}>{example}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="experience-section background-fit-section">
        <SectionHeading
          eyebrow="WHERE YOUR BACKGROUND CAN FIT"
          title="Different degrees, different entry points"
          description="The same industry needs people who can investigate, design, analyse and deliver from different starting disciplines."
        />
        <div className="background-fit-grid">
          {industry.backgroundFits.map((fit) => (
            <article key={fit.field}>
              <h3>{fit.field}</h3>
              <p>{fit.directions.join(' · ')}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="industry-projects">
        <div>
          <p className="eyebrow">WHAT THE WORK CAN LOOK LIKE</p>
          <h2>Representative problems</h2>
          <p>
            Projects vary by organisation, but these examples show the questions
            teams in {industry.name} may tackle.
          </p>
        </div>
        <ol>
          {industry.exampleProjects.map((project) => (
            <li key={project}>{project}</li>
          ))}
        </ol>
      </section>

      <section className="technology-band technology-band--detailed">
        <div>
          <p className="eyebrow">TECHNOLOGIES & TRENDS</p>
          <h2>What is changing the sector</h2>
          <p>
            These developments are reshaping technical work, evidence and
            decision-making.
          </p>
        </div>
        <div>
          {industry.keyTechnologies.map((technology) => (
            <article key={technology.name}>
              <h3>{technology.name}</h3>
              <p>{technology.description}</p>
              <small>{technology.whyItMatters}</small>
            </article>
          ))}
        </div>
      </section>

      <section className="experience-section industry-functions-section">
        <SectionHeading
          eyebrow="CAREER FUNCTIONS"
          title="Where STEM graduates contribute"
          description="Functions describe the work a team performs, not just the title on a job description."
        />
        <div className="function-grid">
          {industry.careerFunctions.map((careerFunction) => (
            <article key={careerFunction.name}>
              <h3>{careerFunction.name}</h3>
              <p>{careerFunction.description}</p>
              <ul>
                {careerFunction.exampleTasks.map((task) => (
                  <li key={task}>{task}</li>
                ))}
              </ul>
              <span>{careerFunction.relevantFields.join(' · ')}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="student-entry-section">
        <div>
          <p className="eyebrow">HOW TO START EXPLORING</p>
          <h2>Build evidence while you study</h2>
          <p>
            You do not need to decide on one destination immediately. Use
            projects, modules and experience to learn which parts of the sector
            hold your attention.
          </p>
        </div>
        <ul>
          {industry.studentEntryPoints.map((entry) => (
            <li key={entry}>
              <CheckCircle2 />
              {entry}
            </li>
          ))}
        </ul>
      </section>

      {employers.length > 0 && (
        <section className="experience-section">
          <SectionHeading
            eyebrow="EMPLOYER LANDSCAPE"
            title="Organisations to investigate"
          />
          <div className="employer-strip">
            {employers.map((company) => (
              <Link key={company.id} href={`/companies/${company.slug}`}>
                <b>{company.name}</b>
                <span>{company.shortDescription}</span>
                <ArrowRight />
              </Link>
            ))}
          </div>
        </section>
      )}
      {opportunities.length > 0 && (
        <section className="experience-section">
          <SectionHeading
            eyebrow={opportunityCollectionLabel(opportunities)}
            title="See related programmes"
            href={`/opportunities?industry=${encodeURIComponent(industry.name)}`}
          />
          <div className="stacked-results">
            {opportunities.map((item) => (
              <OpportunityCard key={item.id} opportunity={item} />
            ))}
          </div>
        </section>
      )}
      {insights.length > 0 && (
        <section className="experience-section">
          <SectionHeading eyebrow="READ NEXT" title="Understand the sector" />
          <div className="insight-grid">
            {insights.map((item) => (
              <InsightCard key={item.id} insight={item} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
