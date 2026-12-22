import { preload } from 'react-dom';
import { Workspace } from './Workspace';
import { needsCatalogue } from '@/lib/workspace-routes';
import {
  loadOpportunityRepository,
  loadOpportunityMonitoring,
} from '@/lib/opportunities/source.server';

export default async function Site({
  pathname,
  industryScope,
}: {
  pathname: string;
  industryScope?: { field?: string; work?: string };
}) {
  const [, section, slug] = pathname.split('/');
  const deferred = process.env.STEMTRACK_BROWSER_CATALOGUE === '1';
  if (deferred && pathname !== '/personalise')
    preload('/ridge.webp', { as: 'image', fetchPriority: 'low' });
  if (deferred && (needsCatalogue(pathname) || section === 'opportunities')) {
    preload('/api/catalogue', {
      as: 'fetch',
      crossOrigin: 'anonymous',
      fetchPriority: 'high',
    });
  }
  const opportunity =
    section === 'opportunities' && slug
      ? (await loadOpportunityRepository()).findPublicBySlug(slug)
      : undefined;
  const monitoring =
    pathname === '/opportunities' && !deferred
      ? await loadOpportunityMonitoring()
      : null;
  return (
    <Workspace
      initialPath={pathname}
      initialOpportunity={opportunity}
      monitoring={monitoring}
      industryScope={industryScope}
    />
  );
}
