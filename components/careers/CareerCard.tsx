import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowRight, Building2 } from 'lucide-react';
import type { Career } from '@/data/types';
import { companies } from '@/data/companies';
import { Tag } from '@/components/shared/Tag';
import { SaveButton } from '@/components/saved/SaveButton';
export function CareerCard({career,match}:{career:Career;match?:{kind:'direct'|'adjacent';reason:string}}){const employers=career.exampleCompanyIds.map(id=>companies.find(company=>company.id===id)?.name).filter(Boolean).slice(0,2);return <article className="career-card">{match&&<div className={`career-match-note career-match-note--${match.kind}`}><b>{match.kind==='direct'?'Direct match':'Adjacent direction'}</b><span>{match.reason}</span></div>}<div className="entity-card-heading"><p className="eyebrow">{career.workStyles[0]}</p><SaveButton type="career" id={career.id} title={career.title}/></div><div><h3>{career.title}</h3><p>{career.summary}</p></div><div className="career-card__backgrounds">{career.stemFields.slice(0,3).map(field=><Tag key={field}>{field}</Tag>)}</div><p className="career-card__employers"><Building2/>{employers.length?employers.join(' · '):career.industries.slice(0,2).join(' · ')}</p><Link href={`/careers/${career.slug}`}>Explore this career<ArrowRight/></Link></article>}
