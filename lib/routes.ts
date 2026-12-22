import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { industriesV2 } from '@/data/industries';
import { insightsV2 } from '@/data/insights';
import { loadOpportunityRepository } from './opportunities/source.server';

const fixedRoutes = new Set([
  '/',
  '/opportunities',
  '/careers',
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

export async function isKnownPath(pathname: string): Promise<boolean> {
  if (fixedRoutes.has(pathname) || entityRoutes.has(pathname)) return true;
  const match = /^\/opportunities\/([^/]+)$/.exec(pathname);
  return Boolean(
    match && (await loadOpportunityRepository()).findPublicBySlug(match[1]),
  );
}
