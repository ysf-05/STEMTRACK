import Site from '@/components/site';
import { metadataForPath } from '@/lib/site-metadata';

export const metadata = metadataForPath('/');

export default function Page(){return <Site pathname="/"/>}
