'use client';

import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowRight, Bookmark, Pencil, RotateCcw } from 'lucide-react';
import type { Preferences } from '@/data/types';
import { opportunitiesV2 } from '@/data/opportunities';
import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { industriesV2 } from '@/data/industries';
import { insightsV2 } from '@/data/insights';
import { clearPreferences, profileValues } from '@/lib/preferences';
import { rankMatches, scoreCareer, scoreCompany, scoreIndustry, scoreInsight, scoreOpportunity } from '@/lib/recommendations';
import { useSavedItems } from '@/hooks/use-saved-items';
import { OpportunityCard } from '@/components/opportunities/OpportunityCard';
import { CareerCard } from '@/components/careers/CareerCard';
import { CompanyCard } from '@/components/companies/CompanyCard';
import { IndustryCard } from '@/components/industries/IndustryCard';
import { InsightCard } from '@/components/insights/InsightCard';
import { MatchExplanation } from './MatchExplanation';
import { SectionHeading } from '@/components/shared/SectionHeading';

export function PersonalisationResults({ preferences, hasProfile = true, onEdit, onReset }: { preferences: Preferences; hasProfile?: boolean; onEdit: () => void; onReset: () => void }) {
  const saved = useSavedItems();
  const savedCareers = careersV2.filter((item) => saved.careerIds.includes(item.id));
  const savedCompanies = companies.filter((item) => saved.companyIds.includes(item.id));
  const savedInsights = insightsV2.filter((item) => saved.insightIds.includes(item.id));
  const hasSaved = savedCareers.length + savedCompanies.length + savedInsights.length > 0;

  const opportunityMatches = rankMatches(opportunitiesV2, scoreOpportunity, preferences);
  const careerMatches = rankMatches(careersV2, scoreCareer, preferences);
  const companyMatches = rankMatches(companies, scoreCompany, preferences);
  const industryMatches = rankMatches(industriesV2, scoreIndustry, preferences);
  const insightMatches = rankMatches(insightsV2, scoreInsight, preferences);
  const opportunities = opportunityMatches.filter((match) => match.eligible && match.reasons.length > 0).slice(0, 3);
  const careers = careerMatches.filter((match) => match.score > 0).slice(0, 3);
  const employers = companyMatches.filter((match) => match.score > 0).slice(0, 3);
  const industries = industryMatches.filter((match) => match.score > 0).slice(0, 3);
  const insights = insightMatches.filter((match) => match.score > 0).slice(0, 3);
  const beyondCareers = careerMatches.filter((match) => match.score === 0).slice(0, 2);
  const beyondCompanies = companyMatches.filter((match) => match.score === 0).slice(0, 2);
  const beyondInsights = insightMatches.filter((match) => match.score === 0).slice(0, 2);
  const hasBeyond = beyondCareers.length + beyondCompanies.length + beyondInsights.length > 0;

  const reset = () => { clearPreferences(); onReset(); };

  return <>
    <section className="my-track-hero">
      <p className="eyebrow">YOUR STEMTRACK</p><h1>MY TRACK</h1>
      <p>Keep useful ideas together and find new directions shaped by what matters to you.</p>
    </section>

    <section className="track-module saved-module">
      <SectionHeading eyebrow="SAVED" title="Your shortlist" description="Saved on this device, ready whenever you return." />
      {!hasSaved && <div className="saved-empty"><Bookmark /><div><h3>Start building your shortlist</h3><p>Save a career, company or Insight and it will appear here.</p></div><Link className="text-link" href="/careers">Explore careers <ArrowRight /></Link></div>}
      {savedCareers.length > 0 && <div className="saved-group"><h3>Careers</h3><div className="career-grid">{savedCareers.map((item) => <CareerCard key={item.id} career={item} />)}</div></div>}
      {savedCompanies.length > 0 && <div className="saved-group"><h3>Companies</h3><div className="company-grid">{savedCompanies.map((item) => <CompanyCard key={item.id} company={item} />)}</div></div>}
      {savedInsights.length > 0 && <div className="saved-group"><h3>Insights</h3><div className="insight-grid">{savedInsights.map((item) => <InsightCard key={item.id} insight={item} />)}</div></div>}
    </section>

    {hasProfile ? <section className="profile-panel"><div><p className="eyebrow">YOUR PROFILE</p><div className="profile-tags">{profileValues(preferences).map((value) => <span key={value}>{value}</span>)}</div></div><div><button onClick={onEdit}><Pencil />Edit preferences</button><button onClick={reset}><RotateCcw />Reset</button></div></section> : <section className="profile-panel profile-panel--empty"><div><p className="eyebrow">MAKE IT YOURS</p><h2>Add your interests for tailored suggestions</h2></div><button className="btn" onClick={onEdit}>Start personalising <ArrowRight /></button></section>}

    {hasProfile && opportunities.length > 0 && <section className="track-module track-module--opportunities"><SectionHeading eyebrow="FOR YOU · OPPORTUNITIES" title="Potential matches—not promises" description="These examples align with your selected stage, interests or location. Always confirm current requirements with the provider." href="/opportunities" /><div className="track-list">{opportunities.map((match) => <div key={match.item.id}><MatchExplanation label={match.label} reasons={match.reasons} /><OpportunityCard opportunity={match.item} /></div>)}</div></section>}
    {hasProfile && careers.length > 0 && <section className="track-module"><SectionHeading eyebrow="FOR YOU · CAREERS" title="Directions connected to your choices" /><div className="career-grid">{careers.map((match) => <div className="matched-card" key={match.item.id}><MatchExplanation label={match.label} reasons={match.reasons} /><CareerCard career={match.item} /></div>)}</div></section>}
    {hasProfile && employers.length > 0 && <section className="track-module track-module--tint"><SectionHeading eyebrow="FOR YOU · EMPLOYERS" title="Companies worth investigating" /><div className="company-grid">{employers.map((match) => <div className="matched-card" key={match.item.id}><MatchExplanation label={match.label} reasons={match.reasons} /><CompanyCard company={match.item} /></div>)}</div></section>}
    {hasProfile && industries.length > 0 && <section className="track-module"><SectionHeading eyebrow="FOR YOU · INDUSTRIES" title="Your sector landscape" /><div className="industry-mini-grid">{industries.map((match, index) => <div className="matched-card" key={match.item.id}><MatchExplanation label={match.label} reasons={match.reasons} /><IndustryCard industry={match.item} index={index} /></div>)}</div></section>}
    {hasProfile && insights.length > 0 && <section className="track-module track-module--editorial"><SectionHeading eyebrow="FOR YOU · INSIGHTS" title="Read your way into the landscape" /><div className="insight-grid">{insights.map((match) => <div className="matched-card" key={match.item.id}><MatchExplanation label={match.label} reasons={match.reasons} /><InsightCard insight={match.item} /></div>)}</div></section>}
    {hasProfile && hasBeyond && <section className="track-module track-module--beyond"><SectionHeading eyebrow="EXPLORE BEYOND YOUR PREFERENCES" title="A few directions outside your current choices" description="These are deliberately broader possibilities, so they are kept separate from your strongest matches." />{beyondCareers.length > 0 && <div className="beyond-group"><h3>Careers</h3><div className="career-grid">{beyondCareers.map((match) => <CareerCard key={match.item.id} career={match.item} />)}</div></div>}{beyondCompanies.length > 0 && <div className="beyond-group"><h3>Companies</h3><div className="company-grid">{beyondCompanies.map((match) => <CompanyCard key={match.item.id} company={match.item} />)}</div></div>}{beyondInsights.length > 0 && <div className="beyond-group"><h3>Insights</h3><div className="insight-grid">{beyondInsights.map((match) => <InsightCard key={match.item.id} insight={match.item} />)}</div></div>}</section>}
  </>;
}
