import type { Metadata } from 'next';
import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { industriesV2 } from '@/data/industries';
import { insightsV2 } from '@/data/insights';
import { opportunitiesV2 } from '@/data/opportunities';
import { isVerifiedOpportunity } from '@/lib/opportunity-presentation';
import { absoluteSiteUrl, isProductionDeployment, siteConfig } from '@/lib/site-config';

const routeCopy: Record<string, { title: string; description: string; noindex?: boolean }> = {
  '/': { title: 'STEM career intelligence', description: 'Explore STEM careers, employers, industries and opportunities through the background and work that matter to you.' },
  '/opportunities': { title: 'STEM opportunities', description: 'Explore structured STEM opportunity records by field, study stage, industry and location.' },
  '/careers': { title: 'STEM career explorer', description: 'Explore STEM career directions by your subject background and the way you like to work.' },
  '/industries': { title: 'STEM industries', description: 'Understand the industries, technologies and problems where STEM graduates contribute.' },
  '/companies': { title: 'STEM employers', description: 'Explore employers by industry, technical focus and location without treating editorial connections as vacancy claims.' },
  '/insights': { title: 'STEM career insights', description: 'Read practical editorial guidance for exploring STEM careers, employers and industries.' },
  '/my-track': { title: 'My Track', description: 'Review your locally saved STEM career profile, shortlist and recommendations.', noindex: true },
  '/personalise': { title: 'Find my STEM path', description: 'Build a local STEMTRACK profile around your studies, work preferences and interests.', noindex: true },
  '/about': { title: 'About STEMTRACK', description: 'Learn how STEMTRACK helps students explore credible connections between STEM backgrounds, careers, industries and employers.' },
  '/methodology': { title: 'Methodology and data', description: 'Understand how STEMTRACK distinguishes factual opportunity data, editorial exploration links and personalised recommendations.' },
  '/privacy': { title: 'Privacy', description: 'Learn how STEMTRACK stores personalisation preferences and saved items locally in your browser.' },
  '/contact': { title: 'Contact', description: 'Learn how to prepare useful corrections and product feedback for STEMTRACK.' },
};

function buildMetadata(title: string, description: string, pathname: string, noindex = false, article = false): Metadata {
  const fullTitle = `${title} | STEMTRACK`;
  const canonicalUrl = absoluteSiteUrl(pathname);
  const shouldNoindex = noindex || !isProductionDeployment;
  return {
    title: fullTitle,
    description,
    alternates: { canonical: canonicalUrl },
    robots: shouldNoindex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: { title: fullTitle, description, siteName: siteConfig.name, type: article ? 'article' : 'website', url: canonicalUrl, images: [{ url: absoluteSiteUrl('/og.png'), width: 1729, height: 910, alt: 'STEMTRACK — Discover where STEM can take you.' }] },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: [absoluteSiteUrl('/og.png')] },
  };
}

export function metadataForPath(pathname: string): Metadata {
  const fixed = routeCopy[pathname];
  if (fixed) return buildMetadata(fixed.title, fixed.description, pathname, fixed.noindex);

  const [, section, slug] = pathname.split('/');
  if (section === 'careers') {
    const item = careersV2.find((value) => value.slug === slug);
    if (item) return buildMetadata(item.title, item.summary, pathname);
  }
  if (section === 'companies') {
    const item = companies.find((value) => value.slug === slug);
    if (item) return buildMetadata(item.name, item.shortDescription, pathname);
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
    const item = opportunitiesV2.find((value) => value.slug === slug);
    if (item) return buildMetadata(item.title, item.summary, pathname, !isVerifiedOpportunity(item));
  }
  return buildMetadata('Page not found', 'The requested STEMTRACK page could not be found.', pathname, true);
}
