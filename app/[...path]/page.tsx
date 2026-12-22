import Site from '@/components/site';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { metadataForPath } from '@/lib/site-metadata.server';
import { isKnownPath } from '@/lib/routes';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ path: string[] }>;
}): Promise<Metadata> {
  const { path } = await params;
  return metadataForPath(`/${path.join('/')}`);
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ path: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { path } = await params;
  const pathname = `/${path.join('/')}`;
  const alias =
    pathname === '/careers'
      ? '/industries'
      : pathname === '/tracker'
        ? '/opportunities'
        : pathname === '/discover'
          ? '/'
          : undefined;
  if (alias) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(await searchParams)) {
      if (Array.isArray(value))
        for (const item of value) query.append(key, item);
      else if (value !== undefined) query.append(key, value);
    }
    permanentRedirect(alias + (query.size ? '?' + query.toString() : ''));
  }
  if (!(await isKnownPath(pathname))) notFound();
  if (pathname === '/industries') {
    const { field, work } = await searchParams;
    return (
      <Site
        pathname={pathname}
        industryScope={{
          field: Array.isArray(field) ? field[0] : field,
          work: Array.isArray(work) ? work[0] : work,
        }}
      />
    );
  }
  return <Site pathname={pathname} />;
}
