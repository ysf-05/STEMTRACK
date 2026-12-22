import { DailyGames } from '@/components/games/DailyGames';
import { Header } from '@/components/layout/Header';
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
import {
  loadOpportunityRepository,
  loadOpportunityMonitoring,
} from '@/lib/opportunities/source.server';
import { careersV2 } from '@/data/careers';
import { industriesV2 } from '@/data/industries';
import { companies } from '@/data/companies';
import { insightsV2 } from '@/data/insights';

function Missing() {
  return (
    <section className="pagehero static-hero">
      <p className="eyebrow">NOT FOUND</p>
      <h1>Page not found</h1>
      <p>
        Return to Discover or use global search to find a career, company,
        industry or opportunity.
      </p>
    </section>
  );
}
export default async function Site({
  pathname,
  industryScope,
}: {
  pathname: string;
  industryScope?: { field?: string; work?: string };
}) {
  const [repository, monitoring] = await Promise.all([
    loadOpportunityRepository(),
    pathname === '/opportunities' ? loadOpportunityMonitoring() : null,
  ]);
  const opportunitiesV2 = repository.listPublic();
  const [, section, slug] = pathname.split('/');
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
    page = <OpportunitiesDirectory heartbeat={monitoring} />;
  else if (section === 'opportunities' && slug) {
    const item = repository.findPublicBySlug(slug);
    page = item ? (
      <OpportunityDetail opportunitiesV2={opportunitiesV2} opportunity={item} />
    ) : (
      <Missing />
    );
  } else if (section === 'careers' && slug) {
    const item = careersV2.find((value) => value.slug === slug);
    page = item ? (
      <CareerDetail opportunitiesV2={opportunitiesV2} career={item} />
    ) : (
      <Missing />
    );
  } else if (pathname === '/industries')
    page = <IndustryExplorer {...industryScope} />;
  else if (section === 'industries' && slug) {
    const item = industriesV2.find((value) => value.slug === slug);
    page = item ? (
      <IndustryDetail opportunitiesV2={opportunitiesV2} industry={item} />
    ) : (
      <Missing />
    );
  } else if (pathname === '/companies') page = <CompaniesExplorer />;
  else if (section === 'companies' && slug) {
    const item = companies.find((value) => value.slug === slug);
    page = item ? (
      <CompanyDetail opportunitiesV2={opportunitiesV2} company={item} />
    ) : (
      <Missing />
    );
  } else if (pathname === '/insights') page = <InsightsLanding />;
  else if (section === 'insights' && slug) {
    const item = insightsV2.find((value) => value.slug === slug);
    page = item ? (
      <InsightArticle opportunitiesV2={opportunitiesV2} insight={item} />
    ) : (
      <Missing />
    );
  } else if (pathname === '/personalise') page = <PersonalisationFlow />;
  else if (pathname === '/my-track') page = <PersonalisationFlow trackMode />;
  else if (
    ['/about', '/methodology', '/privacy', '/contact'].includes(pathname)
  )
    page = <StaticPage kind={pathname.slice(1) as StaticPageKind} />;
  else page = <Missing />;
  return (
    <>
      <div className="landscape" aria-hidden="true" />
      <Header pathname={pathname} />
      <main className={'page-' + (section || 'discover')}>{page}</main>
      <Footer />
    </>
  );
}
