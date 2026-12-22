import { metadataForPage } from './site-metadata';
import { loadOpportunityRepository } from './opportunities/source.server';

export async function metadataForPath(pathname: string) {
  const slug = /^\/opportunities\/([^/]+)$/.exec(pathname)?.[1];
  return metadataForPage(
    pathname,
    slug
      ? (await loadOpportunityRepository()).findPublicBySlug(slug)
      : undefined,
  );
}
