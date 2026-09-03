import { ArrowRight, Search } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { AppLink as Link } from '@/components/shared/AppLink';

export default function NotFound() {
  return <><Header/><main><section className="pagehero not-found-page"><p className="eyebrow">404 · PAGE NOT FOUND</p><h1>This path is not on the map.</h1><p>The page may have moved or the address may be incomplete. Return to Discover, browse career directions or use search in the header.</p><div className="not-found-actions"><Link className="btn" href="/">Return to Discover <ArrowRight /></Link><Link href="/careers"><Search /> Explore careers</Link></div></section></main><Footer/></>;
}
