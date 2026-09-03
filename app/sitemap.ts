import type { MetadataRoute } from 'next';
import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { industriesV2 } from '@/data/industries';
import { insightsV2 } from '@/data/insights';
import { opportunitiesV2 } from '@/data/opportunities';
import { isVerifiedOpportunity } from '@/lib/opportunity-presentation';
import { SITE_URL } from '@/lib/site-metadata';

export default function sitemap(): MetadataRoute.Sitemap {
  const stable = ['/', '/opportunities', '/careers', '/industries', '/companies', '/insights', '/about', '/methodology', '/privacy', '/contact'];
  const entities = [
    ...careersV2.map((item) => `/careers/${item.slug}`),
    ...companies.map((item) => `/companies/${item.slug}`),
    ...industriesV2.map((item) => `/industries/${item.slug}`),
    ...insightsV2.map((item) => `/insights/${item.slug}`),
    ...opportunitiesV2.filter(isVerifiedOpportunity).map((item) => `/opportunities/${item.slug}`),
  ];
  return [...stable, ...entities].map((pathname) => ({ url: new URL(pathname, SITE_URL).href, changeFrequency: pathname.startsWith('/insights/') ? 'monthly' : 'weekly' }));
}
