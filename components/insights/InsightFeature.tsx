import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowRight } from 'lucide-react';
import type { Insight } from '@/data/types';
import { SaveButton } from '@/components/saved/SaveButton';
export function InsightFeature({insight}:{insight:Insight}){return <article className="insight-feature"><div className="insight-feature__meta"><p className="eyebrow">FEATURED STORY · {insight.category}</p><SaveButton type="insight" id={insight.id} title={insight.title}/></div><h2>{insight.title}</h2><p>{insight.standfirst}</p><div><span>{new Date(`${insight.publishedDate}T12:00:00`).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})} · {insight.readingTime} min read</span><Link href={`/insights/${insight.slug}`}>Read the story<ArrowRight/></Link></div></article>}
