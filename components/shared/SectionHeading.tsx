import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowRight } from 'lucide-react';
export function SectionHeading({eyebrow,title,description,href,linkLabel='View all'}:{eyebrow?:string;title:string;description?:string;href?:string;linkLabel?:string}){return <div className="section-heading"><div>{eyebrow&&<p className="eyebrow">{eyebrow}</p>}<h2>{title}</h2>{description&&<p>{description}</p>}</div>{href&&<Link href={href}>{linkLabel}<ArrowRight/></Link>}</div>}
