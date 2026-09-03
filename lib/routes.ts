import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { industriesV2 } from '@/data/industries';
import { insightsV2 } from '@/data/insights';
import { opportunitiesV2 } from '@/data/opportunities';

const fixedRoutes = new Set([
  '/',
  '/opportunities',
  '/careers',
  '/industries',
  '/companies',
  '/insights',
  '/personalise',
  '/my-track',
  '/about',
  '/methodology',
  '/privacy',
  '/contact',
]);

const entityRoutes = new Set([
  ...careersV2.map((item) => `/careers/${item.slug}`),
  ...companies.map((item) => `/companies/${item.slug}`),
  ...industriesV2.map((item) => `/industries/${item.slug}`),
  ...insightsV2.map((item) => `/insights/${item.slug}`),
  ...opportunitiesV2.map((item) => `/opportunities/${item.slug}`),
]);

export function isKnownPath(pathname: string): boolean {
  return fixedRoutes.has(pathname) || entityRoutes.has(pathname);
}
