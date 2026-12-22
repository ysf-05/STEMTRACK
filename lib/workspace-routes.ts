import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { industriesV2 } from '@/data/industries';
import { insightsV2 } from '@/data/insights';

const fixedRoutes = new Set([
  '/',
  '/opportunities',
  '/industries',
  '/companies',
  '/games',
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
]);

export function isWorkspaceRoute(pathname: string) {
  return fixedRoutes.has(pathname) || entityRoutes.has(pathname);
}

export function needsCatalogue(pathname: string) {
  return (
    entityRoutes.has(pathname) ||
    [
      '/',
      '/opportunities',
      '/industries',
      '/companies',
      '/personalise',
      '/my-track',
    ].includes(pathname)
  );
}
