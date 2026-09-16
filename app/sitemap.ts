import type { MetadataRoute } from 'next';
import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { industriesV2 } from '@/data/industries';
import { insightsV2 } from '@/data/insights';
import { loadOpportunityRepository } from '@/lib/opportunities/source.server';
import { isVerifiedOpportunity } from '@/lib/opportunity-presentation';
import { absoluteSiteUrl } from '@/lib/site-config';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const opportunitiesV2 = (await loadOpportunityRepository()).listPublic();
  const stable = ['/', '/opportunities', '/careers', '/industries', '/companies', '/insights', '/about', '/methodology', '/privacy', '/contact'];
  const entities = [
    ...careersV2.map((item) => `/careers/${item.slug}`),
    ...companies.map((item) => `/companies/${item.slug}`),
    ...industriesV2.map((item) => `/industries/${item.slug}`),
    ...insightsV2.map((item) => `/insights/${item.slug}`),
    ...opportunitiesV2.filter(isVerifiedOpportunity).map((item) => `/opportunities/${item.slug}`),
  ];
  return [...stable, ...entities].map((pathname) => ({ url: absoluteSiteUrl(pathname), changeFrequency: pathname.startsWith('/insights/') ? 'monthly' : 'weekly' }));
}
