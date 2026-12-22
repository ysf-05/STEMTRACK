import type { Metadata } from 'next';
import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { industriesV2 } from '@/data/industries';
import { insightsV2 } from '@/data/insights';
import { loadOpportunityRepository } from './opportunities/source.server';
import type { PublicOpportunity } from '@/data/types';
import { isCurrentPublicOpportunity } from '@/lib/opportunities/discovery';
import { absoluteSiteUrl, isProductionDeployment, siteConfig, socialImage } from '@/lib/site-config';

const routeCopy: Record<string, { title: string; description: string; noindex?: boolean; absoluteTitle?: boolean }> = {
  '/': { title: siteConfig.homepageTitle, description: 'Explore credible STEM careers, internships, employers and industries, with practical guidance for choosing your next step.', absoluteTitle: true },
  '/opportunities': { title: 'Opportunity Tracker', description: 'Find verified STEM internships, placements and graduate opportunities by field, study stage, industry and location.' },
  '/careers': { title: 'STEM Career Paths', description: 'Explore STEM career paths by subject background, interests and the kind of work you want to do.' },
  '/industries': { title: 'STEM Industries', description: 'Discover the industries, technologies and real-world problems where STEM skills make an impact.' },
  '/companies': { title: 'STEM Employers & Companies', description: 'Explore STEM employers by industry, technical focus and location, and understand where your background could fit.' },
  '/games': {title:'STEMTRACK Arcade',description:'Play Circuit, Sum Sprint and Signal Lock. Compare daily scores and personal bests.'},
  '/insights': { title: 'STEM Career Insights', description: 'Read practical guidance for comparing STEM careers, understanding employers and testing possible directions.' },
  '/my-track': { title: 'My Track', description: 'Review your locally saved STEM career profile, shortlist and recommendations.', noindex: true },
  '/personalise': { title: 'Find my STEM path', description: 'Build a local STEMTRACK profile around your studies, work preferences and interests.', noindex: true },
  '/about': { title: 'About STEMTRACK', description: 'Learn how STEMTRACK helps students connect their studies and interests with credible careers, industries, employers and opportunities.', absoluteTitle: true },
  '/methodology': { title: 'Methodology and data', description: 'Understand how STEMTRACK distinguishes factual opportunity data, editorial exploration links and personalised recommendations.' },
  '/privacy': { title: 'Privacy', description: 'Learn how STEMTRACK stores personalisation preferences and saved items locally in your browser.' },
  '/contact': { title: 'Contact', description: 'Learn how to prepare useful corrections and product feedback for STEMTRACK.' },
};

function buildMetadata(title: string, description: string, pathname: string, noindex = false, article = false, absoluteTitle = false): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${siteConfig.name}`;
  const canonicalUrl = absoluteSiteUrl(pathname);
  const shouldNoindex = noindex || !isProductionDeployment;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: canonicalUrl },
    robots: shouldNoindex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: { title: fullTitle, description, siteName: siteConfig.name, type: article ? 'article' : 'website', url: canonicalUrl, images: [socialImage] },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: [socialImage] },
  };
}

function cleanOpportunityRole(title: string) {
  return title
    .replace(/\s+[–—-]\s+(?:spring|summer|autumn|fall|winter)\s+\d{4}\s*$/i, '')
    .replace(/\s+[–—-]\s+\d{4}\s*$/, '')
    .trim();
}

function opportunityMetadataTitle(item: PublicOpportunity) {
  const role = cleanOpportunityRole(item.title);
  const naturalTitle = `${role} – ${item.companyName}`;
  if (naturalTitle.length <= 70) return naturalTitle;

  const roleFamily = item.roleFamily?.trim();
  if (roleFamily) {
    const includesType = roleFamily.toLowerCase().includes(item.opportunityType.toLowerCase());
    const structuredRole = includesType ? roleFamily : `${roleFamily} ${item.opportunityType}`;
    return `${structuredRole} – ${item.companyName}`;
  }

  return `${item.opportunityType} – ${item.companyName}`;
}

export async function metadataForPath(pathname: string): Promise<Metadata> {
  const fixed = routeCopy[pathname];
  if (fixed) return buildMetadata(fixed.title, fixed.description, pathname, fixed.noindex, false, fixed.absoluteTitle);

  const [, section, slug] = pathname.split('/');
  if (section === 'careers') {
    const item = careersV2.find((value) => value.slug === slug);
    if (item) return buildMetadata(item.title, item.summary, pathname);
  }
  if (section === 'companies') {
    const item = companies.find((value) => value.slug === slug);
    if (item) return buildMetadata(`${item.name} Careers & Opportunities`, item.shortDescription, pathname);
  }
  if (section === 'industries') {
    const item = industriesV2.find((value) => value.slug === slug);
    if (item) return buildMetadata(item.name, item.summary, pathname);
  }
  if (section === 'insights') {
    const item = insightsV2.find((value) => value.slug === slug);
    if (item) return buildMetadata(item.title, item.standfirst, pathname, false, true);
  }
  if (section === 'opportunities') {
    const item = (await loadOpportunityRepository()).findPublicBySlug(slug);
    if (item) return buildMetadata(opportunityMetadataTitle(item), item.summary, pathname, !isCurrentPublicOpportunity(item));
  }
  return buildMetadata('Page not found', 'The requested STEMTRACK page could not be found.', pathname, true);
}
