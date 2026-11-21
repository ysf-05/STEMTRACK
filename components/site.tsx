import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Home } from '@/components/home/Home';
import { OpportunitiesDirectory } from '@/components/opportunities/OpportunitiesDirectory';
import { OpportunityDetail } from '@/components/opportunities/OpportunityDetail';
import { CareerExplorer } from '@/components/careers/CareerExplorer';
import { CareerDetail } from '@/components/careers/CareerDetail';
import { IndustryExplorer } from '@/components/industries/IndustryExplorer';
import { IndustryDetail } from '@/components/industries/IndustryDetail';
import { CompaniesExplorer } from '@/components/companies/CompaniesExplorer';
import { CompanyDetail } from '@/components/companies/CompanyDetail';
import { InsightsLanding } from '@/components/insights/InsightsLanding';
import { InsightArticle } from '@/components/insights/InsightArticle';
import { PersonalisationFlow } from '@/components/personalisation/PersonalisationFlow';
import { StaticPage, type StaticPageKind } from '@/components/static/StaticPage';
import { loadOpportunityMonitoring, loadOpportunityRepository } from '@/lib/opportunities/source.server';
import { MonitoringStatus } from '@/components/opportunities/MonitoringStatus';
import { latestListingVerification } from '@/lib/opportunities/verification-summary';
import { careersV2 } from '@/data/careers';
import { industriesV2 } from '@/data/industries';
import { companies } from '@/data/companies';
import { insightsV2 } from '@/data/insights';

function Missing(){return <section className="pagehero static-hero"><p className="eyebrow">NOT FOUND</p><h1>This path is not on the map.</h1><p>Return to Discover or use global search to find a career, company, industry, insight or opportunity.</p></section>}
export default async function Site({pathname}:{pathname:string}){const [repository, heartbeat] = await Promise.all([
  loadOpportunityRepository(),
  pathname === '/opportunities' ? loadOpportunityMonitoring() : null,
]);const opportunitiesV2=repository.listPublic();const [,section,slug]=pathname.split('/');let page:React.ReactNode;if(pathname==='/')page=<Home opportunitiesV2={opportunitiesV2}/>;else if(pathname==='/opportunities'){
  const now = new Date();
  page = <OpportunitiesDirectory monitoring={<MonitoringStatus heartbeat={heartbeat} now={now} verifiedAt={latestListingVerification(opportunitiesV2, now)} />}/>;
}else if(section==='opportunities'&&slug){const item=repository.findPublicBySlug(slug);page=item?<OpportunityDetail opportunitiesV2={opportunitiesV2} opportunity={item}/>:<Missing/>}else if(pathname==='/careers')page=<CareerExplorer/>;else if(section==='careers'&&slug){const item=careersV2.find(value=>value.slug===slug);page=item?<CareerDetail opportunitiesV2={opportunitiesV2} career={item}/>:<Missing/>}else if(pathname==='/industries')page=<IndustryExplorer/>;else if(section==='industries'&&slug){const item=industriesV2.find(value=>value.slug===slug);page=item?<IndustryDetail opportunitiesV2={opportunitiesV2} industry={item}/>:<Missing/>}else if(pathname==='/companies')page=<CompaniesExplorer/>;else if(section==='companies'&&slug){const item=companies.find(value=>value.slug===slug);page=item?<CompanyDetail opportunitiesV2={opportunitiesV2} company={item}/>:<Missing/>}else if(pathname==='/insights')page=<InsightsLanding/>;else if(section==='insights'&&slug){const item=insightsV2.find(value=>value.slug===slug);page=item?<InsightArticle opportunitiesV2={opportunitiesV2} insight={item}/>:<Missing/>}else if(pathname==='/personalise')page=<PersonalisationFlow/>;else if(pathname==='/my-track')page=<PersonalisationFlow trackMode/>;else if(['/about','/methodology','/privacy','/contact'].includes(pathname))page=<StaticPage kind={pathname.slice(1) as StaticPageKind}/>;else page=<Missing/>;return <><Header/><main>{page}</main><Footer/></>}
