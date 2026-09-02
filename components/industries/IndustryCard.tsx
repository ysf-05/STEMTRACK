import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowUpRight } from 'lucide-react';
import type { Industry } from '@/data/types';
import { companies } from '@/data/companies';
export function IndustryCard({industry,index=0}:{industry:Industry;index?:number}){const employers=industry.companyIds.map(id=>companies.find(company=>company.id===id)?.name).filter(Boolean).slice(0,3);return <article className={`industry-card industry-card--${index%4}`}><div><p className="eyebrow">SECTOR {String(index+1).padStart(2,'0')}</p><h3>{industry.name}</h3><p>{industry.summary}</p></div><dl><dt>STEM backgrounds</dt><dd>{industry.stemFields.slice(0,3).join(' · ')}</dd><dt>Career functions</dt><dd>{industry.careerFunctions.slice(0,3).map(item=>item.name).join(' · ')}</dd>{employers.length>0&&<><dt>Employers</dt><dd>{employers.join(' · ')}</dd></>}</dl><Link href={`/industries/${industry.slug}`}>Explore the landscape<ArrowUpRight/></Link></article>}
