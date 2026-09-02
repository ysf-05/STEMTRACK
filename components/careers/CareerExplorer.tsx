'use client';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowRight } from 'lucide-react';
import { careersV2 } from '@/data/careers';
import { stemFields, workStyles } from '@/data/taxonomies';
import type { WorkStyle } from '@/data/types';
import { CareerCard } from './CareerCard';
import { SectionHeading } from '@/components/shared/SectionHeading';

const directions=[['Chemistry','Strategy Consulting','strategy-consultant'],['Chemistry','Patent Law','patent-attorney'],['Physics','Semiconductors','semiconductor-process-engineer'],['Biology','Life Sciences Research','biotech-researcher'],['Engineering','Deep-Tech Investing','deep-tech-investor'],['Materials Science','Energy Systems','battery-scientist']];
export function CareerExplorer(){
  const searchParams=useSearchParams(),start=searchParams.get('field')??'',startWork=searchParams.get('work') as WorkStyle|null;
  const [field,setField]=useState(start),[work,setWork]=useState<WorkStyle|null>(startWork);
  const careers=useMemo(()=>careersV2.filter(career=>(!field||career.stemFields.includes(field))&&(!work||career.workStyles.includes(work))),[field,work]);
  const chooseField=(value:string)=>{const next=value===field?'':value;setField(next);const params=new URLSearchParams(window.location.search);if(next)params.set('field',next);else params.delete('field');window.history.replaceState({},'',params.toString()?`/careers?${params}`:'/careers')};
  const chooseWork=(value:WorkStyle)=>{const next=value===work?null:value;setWork(next);const params=new URLSearchParams(window.location.search);if(next)params.set('work',next);else params.delete('work');window.history.replaceState({},'',params.toString()?`/careers?${params}`:'/careers')};
  return <><section className="pagehero careers-hero"><p className="eyebrow">STEMTRACK CAREER EXPLORER</p><h1>Explore where STEM can take you.</h1><p>Start with how you want to work or the subject you already know. The map will surface career directions—not a single prescribed answer.</p></section>
    <section className="experience-section workstyle-section"><SectionHeading eyebrow="EXPLORE BY HOW YOU LIKE TO WORK" title="What kind of problems energise you?"/><div className="workstyle-grid">{workStyles.map((style,index)=><button key={style} className={work===style?'selected':''} onClick={()=>chooseWork(style)}><small>{String(index+1).padStart(2,'0')}</small><span>{style}</span></button>)}</div></section>
    <section className="experience-section field-explorer"><SectionHeading eyebrow="EXPLORE BY YOUR STEM BACKGROUND" title="Use your field as a launch point."/><div className="field-chips">{stemFields.map(value=><button key={value} className={field===value?'selected':''} onClick={()=>chooseField(value)}>{value}</button>)}</div><div className="explorer-results"><div><b>{careers.length} directions</b>{(field||work)&&<button className="text-button" onClick={()=>{setField('');setWork(null);window.history.replaceState({},'','/careers')}}>Reset exploration</button>}</div><div className="career-grid">{careers.map(career=><CareerCard key={career.id} career={career}/>)}</div></div></section>
    <section className="experience-section directions"><SectionHeading eyebrow="NON-OBVIOUS PATHWAYS" title="Career directions worth discovering" description="A STEM background can travel into technical, commercial, legal and investment work."/><div className="direction-list">{directions.map(([from,to,slug])=><Link key={`${from}-${to}`} href={`/careers/${slug}`}><span>{from}</span><ArrowRight/><b>{to}</b></Link>)}</div></section></>;
}
