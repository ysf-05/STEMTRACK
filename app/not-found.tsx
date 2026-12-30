import { ArrowRight, Search } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { AppLink as Link } from '@/components/shared/AppLink';

export default function NotFound() {
  return <><a className="skip-link" href="#content">Skip to content</a><Header/><main id="content" tabIndex={-1}><section className="pagehero not-found-page"><p className="eyebrow">404 · PAGE NOT FOUND</p><h1>This path is not on the map.</h1><p>The page may have moved, or the role may have closed. Open the Tracker for current roles, or use search in the header.</p><div className="not-found-actions"><Link className="btn" href="/opportunities">Open Tracker <ArrowRight /></Link><Link href="/"><Search /> Return to Discover</Link></div></section></main><Footer/></>;
}
