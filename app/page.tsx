import Site from '@/components/site';
import { metadataForPath } from '@/lib/site-metadata';

export async function generateMetadata() { return metadataForPath('/'); }

export default function Page(){return <Site pathname="/"/>}
