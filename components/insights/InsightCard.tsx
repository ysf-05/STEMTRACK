import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowRight } from 'lucide-react';
import type { Insight } from '@/data/types';
export function InsightCard({insight,compact=false}:{insight:Insight;compact?:boolean}){return <article className={compact?'insight-row':'insight-card'}><div><p className="eyebrow">{insight.category}</p><h3>{insight.title}</h3>{!compact&&<p>{insight.standfirst}</p>}<span>{new Date(`${insight.publishedDate}T12:00:00`).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})} · {insight.readingTime} min read</span></div><Link href={`/insights/${insight.slug}`} aria-label={`Read ${insight.title}`}><ArrowRight/></Link></article>}
