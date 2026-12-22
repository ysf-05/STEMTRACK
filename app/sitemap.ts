import type { MetadataRoute } from 'next';
import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { industriesV2 } from '@/data/industries';
import { loadOpportunityRepository } from '@/lib/opportunities/source.server';
import { absoluteSiteUrl } from '@/lib/site-config';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const opportunitiesV2 = (await loadOpportunityRepository()).listCurrent();
  const stable = [
    '/',
    '/opportunities',
    '/industries',
    '/companies',
    '/games',
    '/about',
    '/methodology',
    '/privacy',
    '/contact',
  ];
  const entities = [
    ...careersV2.map((item) => `/careers/${item.slug}`),
    ...companies.map((item) => `/companies/${item.slug}`),
    ...industriesV2.map((item) => `/industries/${item.slug}`),
    ...opportunitiesV2.map((item) => `/opportunities/${item.slug}`),
  ];
  return [...stable, ...entities].map((pathname) => ({
    url: absoluteSiteUrl(pathname),
    changeFrequency: 'weekly',
  }));
}
