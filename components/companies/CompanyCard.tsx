import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowRight, MapPin } from 'lucide-react';
import type { Company } from '@/data/types';
import { Tag } from '@/components/shared/Tag';
export function CompanyCard({company,featured=false}:{company:Company;featured?:boolean}){return <article className={featured?'company-card company-card--featured':'company-card'}><div className="company-monogram">{company.name.split(/\s+/).slice(0,2).map(word=>word[0]).join('')}</div><div><p className="eyebrow">{company.companyType}</p><h3>{company.name}</h3><p>{company.shortDescription}</p><div className="tag-row">{company.industries.slice(0,2).map(item=><Tag key={item}>{item}</Tag>)}</div><p className="company-location"><MapPin/>{company.locations.slice(0,3).join(' · ')}</p><p className="company-functions">{company.careerFunctions.slice(0,3).join(' · ')}</p></div><Link href={`/companies/${company.slug}`}>Explore employer<ArrowRight/></Link></article>}
