'use client';
import { useState } from 'react';
import type { PublicOpportunity } from '@/data/types';
import type { Reading } from '@/lib/opportunities/heartbeat-reader';
import { useWorkspaceNavigation } from '@/hooks/use-workspace-navigation';
import { DailyGames } from '@/components/games/DailyGames';
import {
  CatalogueGate,
  usePublicOpportunities,
} from '@/components/opportunities/OpportunityDataProvider';
import { Header } from '@/components/layout/Header';
import { AppLink } from '@/components/shared/AppLink';
import { Footer } from '@/components/layout/Footer';
import { Home } from '@/components/home/Home';
import { OpportunitiesDirectory } from '@/components/opportunities/OpportunitiesDirectory';
import { OpportunityDetail } from '@/components/opportunities/OpportunityDetail';
import { CareerDetail } from '@/components/careers/CareerDetail';
import { IndustryExplorer } from '@/components/industries/IndustryExplorer';
import { IndustryDetail } from '@/components/industries/IndustryDetail';
import { CompaniesExplorer } from '@/components/companies/CompaniesExplorer';
import { CompanyDetail } from '@/components/companies/CompanyDetail';
import { InsightsLanding } from '@/components/insights/InsightsLanding';
import { InsightArticle } from '@/components/insights/InsightArticle';
import { PersonalisationFlow } from '@/components/personalisation/PersonalisationFlow';
import {
  StaticPage,
  type StaticPageKind,
} from '@/components/static/StaticPage';
import { careersV2 } from '@/data/careers';
import { industriesV2 } from '@/data/industries';
import { companies } from '@/data/companies';
import { insightsV2 } from '@/data/insights';

const cataloguePages: Record<string, string> = {
  '/companies': 'Companies',
  '/industries': 'Industries',
};

function Missing({ expired = false }: { expired?: boolean }) {
  return (
    <section className="pagehero static-hero not-found-page">
      <p className="eyebrow">NOT FOUND</p>
      <h1>{expired ? 'This role is no longer listed' : 'Page not found'}</h1>
      <p>
        {expired
          ? 'It may have closed or been withdrawn by the employer. Current roles are in the Tracker.'
          : 'The page may have moved or the address may be incomplete.'}
      </p>
      <div className="not-found-actions">
        <AppLink className="btn" href="/opportunities">
          Open Tracker
        </AppLink>
        <AppLink href="/">Return to Discover</AppLink>
      </div>
    </section>
  );
}
export function Workspace({
  initialPath,
  initialOpportunity,
  monitoring,
  industryScope,
}: {
  initialPath: string;
  initialOpportunity?: PublicOpportunity;
  monitoring: Reading | null;
  industryScope?: { field?: string; work?: string };
}) {
  const catalogue = usePublicOpportunities(false);
  const { pathname, visit, opportunity } = useWorkspaceNavigation(
    initialPath,
    catalogue,
    initialOpportunity,
  );
  const [ascent,track]=useState({visit,step:0});
  const [, section, slug] = pathname.split('/');
  const deferred = process.env.STEMTRACK_BROWSER_CATALOGUE === '1';
  let page: React.ReactNode;
  if (pathname === '/') page = <Home />;
  else if (pathname === '/games')
    page = (
      <div className="games-hub">
        <div className="station-banner">
          <div>
            <h1>Arcade</h1>
            <p>
              Three daily games. Beat your best or practise with a new puzzle.
            </p>
          </div>
        </div>
        <DailyGames full />
      </div>
    );
  else if (pathname === '/opportunities')
    page = <OpportunitiesDirectory monitoring={monitoring} />;
  else if (section === 'opportunities' && slug) {
    const item = opportunity;
    page = item ? <OpportunityDetail opportunity={item} /> : <Missing expired />;
  } else if (section === 'careers' && slug) {
    const item = careersV2.find((value) => value.slug === slug);
    page = item ? <CareerDetail career={item} /> : <Missing />;
  } else if (pathname === '/industries')
    page = <IndustryExplorer {...(visit ? undefined : industryScope)} />;
  else if (section === 'industries' && slug) {
    const item = industriesV2.find((value) => value.slug === slug);
    page = item ? <IndustryDetail industry={item} /> : <Missing />;
  } else if (pathname === '/companies') page = <CompaniesExplorer />;
  else if (section === 'companies' && slug) {
    const item = companies.find((value) => value.slug === slug);
    page = item ? <CompanyDetail company={item} /> : <Missing />;
  } else if (pathname === '/insights') page = <InsightsLanding />;
  else if (section === 'insights' && slug) {
    const item = insightsV2.find((value) => value.slug === slug);
    page = item ? <InsightArticle insight={item} /> : <Missing />;
  } else if (pathname === '/personalise') page = <PersonalisationFlow onStep={step=>track({visit,step})} />;
  else if (pathname === '/my-track') page = <PersonalisationFlow trackMode />;
  else if (
    ['/about', '/methodology', '/privacy', '/contact'].includes(pathname)
  )
    page = <StaticPage kind={pathname.slice(1) as StaticPageKind} />;
  else page = <Missing />;
  const title = cataloguePages[pathname];
  if (deferred && title)
    page = <CatalogueGate title={title}>{page}</CatalogueGate>;
  return (
    <>
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <div className="landscape" aria-hidden="true" />
      <Header pathname={pathname} trailStep={pathname==='/personalise' ? (ascent.visit===visit?ascent.step:0) : undefined}/>
      <main
        id="content"
        tabIndex={-1}
        key={visit}
        className={'page-' + (section || 'discover')}
      >
        {page}
      </main>
      <Footer />
    </>
  );
}
