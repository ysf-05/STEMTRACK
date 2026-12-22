import { isWorkspaceRoute } from './workspace-routes';
import { loadOpportunityRepository } from './opportunities/source.server';

export async function isKnownPath(pathname: string): Promise<boolean> {
  if (pathname === '/careers' || isWorkspaceRoute(pathname)) return true;
  const match = /^\/opportunities\/([^/]+)$/.exec(pathname);
  return Boolean(
    match && (await loadOpportunityRepository()).findPublicBySlug(match[1]),
  );
}
