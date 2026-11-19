'use client';

import { useState } from 'react';
import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowRight, Bookmark, Pencil, RotateCcw } from 'lucide-react';
import type { Preferences, SavedEntityType } from '@/data/types';
import { usePublicOpportunities } from '@/components/opportunities/OpportunityDataProvider';
import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { industriesV2 } from '@/data/industries';
import { insightsV2 } from '@/data/insights';
import { clearPreferences, profileValues } from '@/lib/preferences';
import { rankMatches, scoreCareer, scoreCompany, scoreIndustry, scoreInsight, scoreOpportunity } from '@/lib/recommendations';
import { useSavedItems } from '@/hooks/use-saved-items';
import { OpportunityCard } from '@/components/opportunities/OpportunityCard';
import { MatchExplanation } from './MatchExplanation';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { SaveButton } from '@/components/saved/SaveButton';
import { resolveSavedOpportunities } from '@/lib/saved';
import { isCurrentPublicOpportunity } from '@/lib/opportunities/discovery';

type PreviewProps = {
  eyebrow: string;
  title: string;
  description: string;
  href: string;
  label?: string;
  reasons?: string[];
};

function TrackPreviewCard({ eyebrow, title, description, href, label, reasons }: PreviewProps) {
  return <article className="track-preview-card">
    <div>
      <p className="eyebrow">{eyebrow}</p>
      {label ? <span className="track-match-label">{label}</span> : null}
    </div>
    <h3>{title}</h3>
    <p>{description}</p>
    {reasons?.length ? <p className="track-preview-reason">Why it fits: {reasons.slice(0, 2).join(' · ')}</p> : null}
    <Link href={href}>Explore <ArrowRight /></Link>
  </article>;
}

function SavedPreviewCard({ type, id, title, description, href }: { type: SavedEntityType; id: string; title: string; description: string; href: string }) {
  return <article className="saved-preview-card">
    <div className="saved-preview-card__heading"><p className="eyebrow">{type}</p><SaveButton type={type} id={id} title={title} /></div>
    <h3>{title}</h3>
    <p>{description}</p>
    <Link href={href}>Open <ArrowRight /></Link>
  </article>;
}

function queryPath(path: string, entries: Array<[string, string | undefined]>) {
  const query = new URLSearchParams();
  entries.forEach(([key, value]) => { if (value) query.set(key, value); });
  return query.size ? `${path}?${query}` : path;
}

export function PersonalisationResults({ preferences, hasProfile = true, onEdit, onReset }: { preferences: Preferences; hasProfile?: boolean; onEdit: () => void; onReset: () => void }) {
  const opportunitiesV2 = usePublicOpportunities();
  const saved = useSavedItems();
  const [showAllSaved, setShowAllSaved] = useState(false);
  const [showAllOpportunities, setShowAllOpportunities] = useState(false);
  const savedOpportunities = resolveSavedOpportunities(saved, opportunitiesV2);
  const savedCareers = careersV2.filter((item) => saved.careerIds.includes(item.id));
  const savedCompanies = companies.filter((item) => saved.companyIds.includes(item.id));
  const savedInsights = insightsV2.filter((item) => saved.insightIds.includes(item.id));
  const savedItems = [
    ...savedCareers.map((item) => ({ type: 'career' as const, id: item.id, title: item.title, description: item.summary, href: `/careers/${item.slug}` })),
    ...savedCompanies.map((item) => ({ type: 'company' as const, id: item.id, title: item.name, description: item.shortDescription, href: `/companies/${item.slug}` })),
    ...savedInsights.map((item) => ({ type: 'insight' as const, id: item.id, title: item.title, description: item.standfirst, href: `/insights/${item.slug}` })),
  ];
  const hasSaved = savedItems.length > 0;

  const opportunityMatches = rankMatches(opportunitiesV2.filter((item) => isCurrentPublicOpportunity(item)), scoreOpportunity, preferences);
  const careerMatches = rankMatches(careersV2, scoreCareer, preferences);
  const companyMatches = rankMatches(companies, scoreCompany, preferences);
  const industryMatches = rankMatches(industriesV2, scoreIndustry, preferences);
  const insightMatches = rankMatches(insightsV2, scoreInsight, preferences);
  const opportunities = opportunityMatches.filter((match) => preferences.stage.length > 0 && match.eligible && match.reasons.length > 0).slice(0, 2);
  const careers = careerMatches.filter((match) => match.score > 0).slice(0, 3);
  const employers = companyMatches.filter((match) => match.score > 0).slice(0, 3);
  const industries = industryMatches.filter((match) => match.score > 0).slice(0, 2);
  const insights = insightMatches.filter((match) => match.score > 0).slice(0, 2);
  const beyond = [
    ...careerMatches.filter((match) => match.score === 0).slice(0, 1).map((match) => ({ eyebrow: 'Career', title: match.item.title, description: match.item.summary, href: `/careers/${match.item.slug}` })),
    ...companyMatches.filter((match) => match.score === 0).slice(0, 1).map((match) => ({ eyebrow: 'Employer', title: match.item.name, description: match.item.shortDescription, href: `/companies/${match.item.slug}` })),
    ...insightMatches.filter((match) => match.score === 0).slice(0, 1).map((match) => ({ eyebrow: 'Insight', title: match.item.title, description: match.item.standfirst, href: `/insights/${match.item.slug}` })),
  ];
  const recommendationCount = opportunities.length + careers.length + employers.length + industries.length + insights.length;
  const values = profileValues(preferences);
  const careerHref = queryPath('/careers', [['field', preferences.fields[0]], ['work', preferences.work[0]]]);
  const companyHref = queryPath('/companies', [['field', preferences.fields[0]], ['industry', preferences.industries[0]], ['location', preferences.locations[0]]]);
  const opportunityHref = queryPath('/opportunities', [['field', preferences.fields[0]], ['stage', preferences.stage[0]], ['location', preferences.locations[0]]]);
  const reset = () => { clearPreferences(); onReset(); };

  return <>
    <section className="my-track-hero my-track-dashboard-hero">
      <div className="my-track-hero__intro">
        <p className="eyebrow">MY TRACK · YOUR PERSONAL STEM WORKSPACE</p>
        <h1>Keep your shortlist and recommendations in one place.</h1>
        <p>Recommendations are shaped by your profile, and anything you save while exploring appears here.</p>
        <div className="my-track-hero__actions">
          <button className="btn" onClick={onEdit}><Pencil />{hasProfile ? 'Edit profile' : 'Create your profile'}</button>
          {hasProfile ? <button className="text-button" onClick={reset}><RotateCcw />Reset profile</button> : null}
        </div>
        {hasProfile && values.length ? <div className="profile-tags my-track-profile-tags" aria-label="Your profile">{values.slice(0, 5).map((value) => <span key={value}>{value}</span>)}{values.length > 5 ? <span>+{values.length - 5}</span> : null}</div> : <p className="my-track-profile-prompt">Add your interests to unlock tailored suggestions. You can still save items before creating a profile.</p>}
      </div>
      <div className="my-track-overview" aria-label="My Track overview">
        <div><strong>{savedItems.length + savedOpportunities.length}</strong><span>Saved on this device</span></div>
        <div><strong>{hasProfile ? recommendationCount : 0}</strong><span>Recommendations from your profile</span></div>
      </div>
    </section>

    <section className="track-module saved-opportunities-module">
      <SectionHeading eyebrow="YOUR NEXT STEPS" title="Saved opportunities" description="Keep opportunities within reach. Check deadlines and the employer’s current listing before applying." />
      {savedOpportunities.length ? <><div className="stacked-results">{savedOpportunities.slice(0, showAllOpportunities ? savedOpportunities.length : 3).map((item) => <OpportunityCard key={item.id} opportunity={item} showDeadline />)}</div>{savedOpportunities.length > 3 && <button className="text-button saved-view-all" type="button" aria-expanded={showAllOpportunities} onClick={() => setShowAllOpportunities((value) => !value)}>{showAllOpportunities ? 'Show fewer saved opportunities' : `View all saved opportunities (${savedOpportunities.length})`}</button>}</> : <div className="saved-empty"><Bookmark /><div><h3>Keep a possible next step</h3><p>Save opportunities while you explore. Careers, companies and Insights stay in the shortlist below.</p></div><Link className="text-link" href="/opportunities">Explore opportunities <ArrowRight /></Link></div>}
    </section>

    <section className="track-module saved-module">
      <SectionHeading eyebrow="YOUR SHORTLIST" title="Saved for later" description="Save a career, company or Insight anywhere on STEMTRACK and it will appear here on this device." />
      {!hasSaved && <div className="saved-empty"><Bookmark /><div><h3>Your shortlist is ready when you are</h3><p>Use Save while exploring a career, company or Insight. Your choices will collect here.</p></div><Link className="text-link" href="/careers">Explore careers <ArrowRight /></Link></div>}
      {hasSaved && <><div className="saved-preview-grid">{savedItems.slice(0, showAllSaved ? savedItems.length : 3).map((item) => <SavedPreviewCard key={`${item.type}-${item.id}`} {...item} />)}</div>{savedItems.length > 3 ? <button className="text-button saved-view-all" type="button" aria-expanded={showAllSaved} onClick={() => setShowAllSaved((value) => !value)}>{showAllSaved ? 'Show compact shortlist' : `View all saved (${savedItems.length})`}</button> : null}</>}
    </section>

    {hasProfile && opportunities.length > 0 && <section className="track-module track-module--opportunities"><SectionHeading eyebrow="FOR YOU · OPPORTUNITIES" title="Potential matches—not promises" description="Matched to your profile. Always confirm current requirements with the provider." href={opportunityHref} linkLabel="View more" /><div className="track-list">{opportunities.map((match) => <div key={match.item.id}><MatchExplanation label={match.label} reasons={match.reasons} /><OpportunityCard opportunity={match.item} /></div>)}</div></section>}
    {hasProfile && careers.length > 0 && <section className="track-module"><SectionHeading eyebrow="FOR YOU · CAREERS" title="Directions connected to your choices" href={careerHref} linkLabel="View more" /><div className="track-preview-grid">{careers.map((match) => <TrackPreviewCard key={match.item.id} eyebrow={match.item.workStyles[0]} title={match.item.title} description={match.item.summary} href={`/careers/${match.item.slug}`} label={match.label} reasons={match.reasons} />)}</div></section>}
    {hasProfile && employers.length > 0 && <section className="track-module track-module--tint"><SectionHeading eyebrow="FOR YOU · EMPLOYERS" title="Organisations worth investigating" description="Editorial recommendations based on your interests—not evidence of current hiring." href={companyHref} linkLabel="View more" /><div className="track-preview-grid">{employers.map((match) => <TrackPreviewCard key={match.item.id} eyebrow={match.item.companyType} title={match.item.name} description={match.item.shortDescription} href={`/companies/${match.item.slug}`} label={match.label} reasons={match.reasons} />)}</div></section>}
    {hasProfile && industries.length > 0 && <section className="track-module"><SectionHeading eyebrow="FOR YOU · INDUSTRIES" title="Your sector landscape" href="/industries" linkLabel="View more" /><div className="track-preview-grid track-preview-grid--two">{industries.map((match) => <TrackPreviewCard key={match.item.id} eyebrow="Industry" title={match.item.name} description={match.item.summary} href={`/industries/${match.item.slug}`} label={match.label} reasons={match.reasons} />)}</div></section>}
    {hasProfile && insights.length > 0 && <section className="track-module track-module--editorial"><SectionHeading eyebrow="FOR YOU · INSIGHTS" title="Read your way into the landscape" href="/insights" linkLabel="View more" /><div className="track-preview-grid track-preview-grid--two">{insights.map((match) => <TrackPreviewCard key={match.item.id} eyebrow={match.item.category} title={match.item.title} description={match.item.standfirst} href={`/insights/${match.item.slug}`} label={match.label} reasons={match.reasons} />)}</div></section>}
    {hasProfile && beyond.length > 0 && <section className="track-module track-module--beyond"><SectionHeading eyebrow="EXPLORE BEYOND" title="A few ideas outside your current choices" description="A compact set of broader possibilities, kept separate from your strongest matches." /><div className="track-preview-grid">{beyond.map((item) => <TrackPreviewCard key={`${item.eyebrow}-${item.title}`} {...item} />)}</div></section>}
  </>;
}
