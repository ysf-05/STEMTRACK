import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { Career } from '@/data/types';
import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { opportunitiesV2 } from '@/data/opportunities';
import { CareerPathway } from './CareerPathway';
import { CareerCard } from './CareerCard';
import { OpportunityCard } from '@/components/opportunities/OpportunityCard';
import { DetailHeroFooter } from '@/components/shared/DetailHeroFooter';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { SaveButton } from '@/components/saved/SaveButton';
import { opportunityCollectionLabel } from '@/lib/opportunity-presentation';

export function CareerDetail({ career }: { career: Career }) {
  const employers = companies.filter((company) =>
      career.exampleCompanyIds.includes(company.id),
    ),
    related = careersV2
      .filter((item) => career.relatedCareerIds.includes(item.id))
      .slice(0, 3),
    opportunities = opportunitiesV2
      .filter(
        (item) =>
          item.stemFields.some((field) => career.stemFields.includes(field)) &&
          item.industries.some((industry) =>
            career.industries.includes(industry),
          ),
      )
      .slice(0, 3);
  return (
    <>
      <section className="detail-hero career-detail-hero">
        <Link href="/careers">
          <ArrowLeft />
          Back to careers
        </Link>
        <p className="eyebrow">CAREER PROFILE · {career.workStyles[0]}</p>
        <h1>{career.title}</h1>
        <p>{career.summary}</p>
        <DetailHeroFooter tags={career.stemFields} label="Relevant STEM backgrounds">
          <SaveButton type="career" id={career.id} title={career.title} />
        </DetailHeroFooter>
      </section>
      <section className="career-detail-layout">
        <div className="detail-content">
          <section>
            <p className="eyebrow">01 · THE ROLE</p>
            <h2>What is this career?</h2>
            <p>{career.description}</p>
          </section>
          <section>
            <p className="eyebrow">02 · THE WORK</p>
            <h2>What people actually do</h2>
            <ul className="task-list">
              {career.typicalTasks.map((task) => (
                <li key={task}>
                  <CheckCircle2 />
                  {task}
                </li>
              ))}
            </ul>
            <div className="project-callout">
              <span>A typical project</span>
              <p>{career.projectExample}</p>
            </div>
          </section>
          <section>
            <p className="eyebrow">03 · THE TOOLKIT</p>
            <h2>Skills that matter</h2>
            <div className="skill-grid">
              {career.skills.map((skill, index) => (
                <div key={skill}>
                  <small>{String(index + 1).padStart(2, '0')}</small>
                  <b>{skill}</b>
                </div>
              ))}
            </div>
          </section>
          <section>
            <p className="eyebrow">04 · ROUTES IN</p>
            <h2>More than one pathway</h2>
            <p>{career.postgraduateStudy}</p>
            <CareerPathway routes={career.pathwaySteps} career={career.title} />
          </section>
          <section>
            <p className="eyebrow">05 · BECOMING COMPETITIVE</p>
            <h2>Build evidence, not just interest.</h2>
            <p>{career.competitiveness}</p>
            <ol className="route-list">
              {career.educationRoutes.map((route) => (
                <li key={route}>{route}</li>
              ))}
            </ol>
          </section>
        </div>
        <aside className="detail-aside">
          <p className="eyebrow">AT A GLANCE</p>
          <dl>
            <dt>Work styles</dt>
            <dd>{career.workStyles.join(' · ')}</dd>
            <dt>Industries</dt>
            <dd>{career.industries.join(' · ')}</dd>
            <dt>Postgraduate study</dt>
            <dd>{career.postgraduateStudy}</dd>
          </dl>
          <Link
            className="btn"
            href={`/opportunities?field=${encodeURIComponent(career.stemFields[0])}`}
          >
            Relevant opportunities
            <ArrowRight />
          </Link>
        </aside>
      </section>
      {employers.length > 0 && (
        <section className="experience-section">
          <SectionHeading
            eyebrow="EDITORIAL CONNECTIONS"
            title="Employers to explore"
            description="Starting points based on related technical work—not evidence of a current vacancy."
          />
          <div className="employer-strip">
            {employers.map((company) => (
              <Link key={company.id} href={`/companies/${company.slug}`}>
                <b>{company.name}</b>
                <span>{company.industries.slice(0, 2).join(' · ')}</span>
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
            title="Related opportunities on STEMTRACK"
            href={`/opportunities?field=${encodeURIComponent(career.stemFields[0])}`}
          />
          <div className="stacked-results">
            {opportunities.map((item) => (
              <OpportunityCard key={item.id} opportunity={item} />
            ))}
          </div>
        </section>
      )}
      {related.length > 0 && (
        <section className="experience-section">
          <SectionHeading eyebrow="KEEP EXPLORING" title="Related careers" />
          <div className="career-grid">
            {related.map((item) => (
              <CareerCard key={item.id} career={item} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
