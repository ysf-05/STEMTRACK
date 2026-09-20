import Site from '@/components/site';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { metadataForPath } from '@/lib/site-metadata';
import { isKnownPath } from '@/lib/routes';

export async function generateMetadata({params}:{params:Promise<{path:string[]}>}):Promise<Metadata>{
  const {path}=await params;
  return metadataForPath(`/${path.join('/')}`);
}

export default async function Page({params}:{params:Promise<{path:string[]}>}){
  const {path}=await params;
  const pathname=`/${path.join('/')}`;
  if(!await isKnownPath(pathname)) notFound();
  return <Site pathname={pathname}/>;
}
