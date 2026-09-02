import Site from '@/components/site';
import type { Metadata } from 'next';
import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { industriesV2 } from '@/data/industries';
import { insightsV2 } from '@/data/insights';
import { opportunitiesV2 } from '@/data/opportunities';

export async function generateMetadata({params}:{params:Promise<{path:string[]}>}):Promise<Metadata>{
  const {path}=await params,[section,slug]=path;
  if(!slug)return {};
  let title='',description='';
  if(section==='careers'){const item=careersV2.find(value=>value.slug===slug);title=item?.title??'';description=item?.summary??''}
  else if(section==='companies'){const item=companies.find(value=>value.slug===slug);title=item?.name??'';description=item?.shortDescription??''}
  else if(section==='industries'){const item=industriesV2.find(value=>value.slug===slug);title=item?.name??'';description=item?.summary??''}
  else if(section==='insights'){const item=insightsV2.find(value=>value.slug===slug);title=item?.title??'';description=item?.standfirst??''}
  else if(section==='opportunities'){const item=opportunitiesV2.find(value=>value.slug===slug);title=item?.title??'';description=item?.summary??''}
  if(!title)return {};
  const fullTitle=`${title} — STEMTRACK`;
  return {title:fullTitle,description,openGraph:{title:fullTitle,description,images:[]},twitter:{title:fullTitle,description,images:[]}};
}

export default async function Page({params}:{params:Promise<{path:string[]}>}){
  const {path}=await params;
  return <Site pathname={`/${path.join('/')}`}/>;
}
