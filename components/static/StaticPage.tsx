import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowRight } from 'lucide-react';
import { staticPageCopy, type StaticPageKind } from '@/data/site-copy';
import { siteConfig } from '@/lib/site-config';

export type { StaticPageKind } from '@/data/site-copy';

export function StaticPage({ kind }: { kind: StaticPageKind }) {
  const page = staticPageCopy[kind];
  return <><section className="pagehero static-hero"><p className="eyebrow">{page.eyebrow}</p><h1>{page.title}</h1><p>{page.intro}</p></section><section className="static-content">{page.sections.map(([title, text], index) => <section key={title}><span>{String(index + 1).padStart(2, '0')}</span><div className="prose"><h2>{title}</h2><p>{text}</p></div></section>)}{kind === 'contact' ? <aside className="contact-callout"><p className="eyebrow">Get in touch</p><p>Questions, feedback or data corrections?</p><a href={`mailto:${siteConfig.contactEmail}`}>Email us at {siteConfig.contactEmail}</a></aside> : null}<Link href="/">Return to STEMTRACK <ArrowRight /></Link></section></>;
}
