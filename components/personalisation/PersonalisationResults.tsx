import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowRight, Pencil, RotateCcw } from 'lucide-react';
import type { Preferences } from '@/data/types';
import { opportunitiesV2 } from '@/data/opportunities';
import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { industriesV2 } from '@/data/industries';
import { insightsV2 } from '@/data/insights';
import { clearPreferences, profileValues } from '@/lib/preferences';
import {
  rankMatches,
  scoreCareer,
  scoreCompany,
  scoreIndustry,
  scoreInsight,
  scoreOpportunity,
} from '@/lib/recommendations';
import { OpportunityCard } from '@/components/opportunities/OpportunityCard';
import { CareerCard } from '@/components/careers/CareerCard';
import { CompanyCard } from '@/components/companies/CompanyCard';
import { IndustryCard } from '@/components/industries/IndustryCard';
import { InsightCard } from '@/components/insights/InsightCard';
import { MatchExplanation } from './MatchExplanation';
import { SectionHeading } from '@/components/shared/SectionHeading';
export function PersonalisationResults({
  preferences,
  onEdit,
  onReset,
}: {
  preferences: Preferences;
  onEdit: () => void;
  onReset: () => void;
}) {
  const opportunities = rankMatches(
      opportunitiesV2,
      scoreOpportunity,
      preferences,
    )
      .filter((match) => match.eligible)
      .slice(0, 3),
    careers = rankMatches(careersV2, scoreCareer, preferences).slice(0, 3),
    employers = rankMatches(companies, scoreCompany, preferences).slice(0, 3),
    industries = rankMatches(industriesV2, scoreIndustry, preferences).slice(
      0,
      3,
    ),
    insights = rankMatches(insightsV2, scoreInsight, preferences).slice(0, 3);
  const reset = () => {
    clearPreferences();
    onReset();
  };
  return (
    <>
      <section className="my-track-hero">
        <p className="eyebrow">YOUR STEMTRACK</p>
        <h1>MY TRACK</h1>
        <p>
          A transparent, device-local view of careers, employers and potential
          opportunities connected to your choices.
        </p>
      </section>
      <section className="profile-panel">
        <div>
          <p className="eyebrow">YOUR PROFILE</p>
          <div className="profile-tags">
            {profileValues(preferences).map((value) => (
              <span key={value}>{value}</span>
            ))}
          </div>
        </div>
        <div>
          <button onClick={onEdit}>
            <Pencil />
            Edit preferences
          </button>
          <button onClick={reset}>
            <RotateCcw />
            Reset
          </button>
        </div>
      </section>
      <section className="track-module track-module--opportunities">
        <SectionHeading
          eyebrow="TOP OPPORTUNITY MATCHES"
          title="Potential matches—not promises"
          description="Eligibility is shown only when stage, field and relevant year requirements align."
          href="/opportunities"
        />
        <div className="track-list">
          {opportunities.map((match) => (
            <div key={match.item.id}>
              <MatchExplanation label={match.label} reasons={match.reasons} />
              <OpportunityCard opportunity={match.item} />
            </div>
          ))}
        </div>
      </section>
      <section className="track-module">
        <SectionHeading
          eyebrow="CAREERS TO EXPLORE"
          title="Directions that fit how you think"
        />
        <div className="career-grid">
          {careers.map((match) => (
            <div className="matched-card" key={match.item.id}>
              <MatchExplanation label={match.label} reasons={match.reasons} />
              <CareerCard career={match.item} />
            </div>
          ))}
        </div>
      </section>
      <section className="track-module track-module--tint">
        <SectionHeading
          eyebrow="EMPLOYERS WORTH INVESTIGATING"
          title="Companies connected to your interests"
        />
        <div className="company-grid">
          {employers.map((match) => (
            <div className="matched-card" key={match.item.id}>
              <MatchExplanation label={match.label} reasons={match.reasons} />
              <CompanyCard company={match.item} />
            </div>
          ))}
        </div>
      </section>
      <section className="track-module">
        <SectionHeading
          eyebrow="INDUSTRIES FOR YOU"
          title="Your sector landscape"
        />
        <div className="industry-mini-grid">
          {industries.map((match, index) => (
            <div className="matched-card" key={match.item.id}>
              <MatchExplanation label={match.label} reasons={match.reasons} />
              <IndustryCard industry={match.item} index={index} />
            </div>
          ))}
        </div>
      </section>
      <section className="track-module track-module--editorial">
        <SectionHeading
          eyebrow="INSIGHTS FOR YOUR INTERESTS"
          title="Read your way into the landscape"
        />
        <div className="insight-grid">
          {insights.map((match) => (
            <div className="matched-card" key={match.item.id}>
              <MatchExplanation label={match.label} reasons={match.reasons} />
              <InsightCard insight={match.item} />
            </div>
          ))}
        </div>
        <Link className="text-link" href="/insights">
          Explore all Insights
          <ArrowRight />
        </Link>
      </section>
    </>
  );
}
