import type { Career, Company, Industry, Insight, Opportunity, Preferences, WorkStyle } from '@/data/types';

export type MatchLabel='Excellent match'|'Strong match'|'Worth exploring';
export interface Match<T>{item:T;score:number;label:MatchLabel;reasons:string[];eligible?:boolean}
const overlap=(selected:string[],available:string[])=>selected.filter(value=>available.includes(value));
const label=(score:number):MatchLabel=>score>=10?'Excellent match':score>=6?'Strong match':'Worth exploring';

export function scoreOpportunity(item:Opportunity,prefs:Preferences):Match<Opportunity>{
  const stage=overlap(prefs.stage,item.educationStages),year=overlap(prefs.undergraduateYears,item.undergraduateYears),fields=overlap(prefs.fields,item.stemFields),industries=overlap(prefs.industries,item.industries),locations=overlap(prefs.locations,item.locations),types=prefs.opportunityTypes.filter(value=>value===item.opportunityType);
  const eligible=stage.length>0&&fields.length>0&&(!prefs.stage.includes('Undergraduate')||item.undergraduateYears.length===0||year.length>0);
  const score=stage.length*4+year.length*2+fields.length*4+industries.length*3+locations.length*3+types.length*3;
  return {item,score,label:label(score),eligible,reasons:[...fields,...stage,...year,...industries,...locations,...types].slice(0,4)};
}
export function scoreCareer(item:Career,prefs:Preferences):Match<Career>{const fields=overlap(prefs.fields,item.stemFields),work=overlap(prefs.work,item.workStyles),industries=overlap(prefs.industries,item.industries),score=fields.length*4+work.length*4+industries.length*3;return {item,score,label:label(score),reasons:[...fields,...work,...industries].slice(0,4)};}
const companyFunctions:Record<WorkStyle,string[]>={'Discover & Research':['Research & Development'],'Build & Engineer':['Engineering','Technology','Operations'],'Analyse & Model':['Technology','Investment / Finance'],'Advise & Strategise':['Consulting','Commercial / Strategy'],'Treat & Care':['Healthcare'],'Invest & Commercialise':['Investment / Finance','Commercial / Strategy'],'Teach & Communicate':['Commercial / Strategy'],'Protect & Regulate':['Sustainability','Healthcare']};
export function scoreCompany(item:Company,prefs:Preferences):Match<Company>{const fields=overlap(prefs.fields,item.stemFields),work=prefs.work.filter(style=>companyFunctions[style].some(value=>item.careerFunctions.includes(value))),industries=overlap(prefs.industries,item.industries),locations=overlap(prefs.locations,item.locations),score=fields.length*4+work.length*3+industries.length*3+locations.length*3;return {item,score,label:label(score),reasons:[...fields,...work,...industries,...locations].slice(0,4)};}
export function scoreIndustry(item:Industry,prefs:Preferences):Match<Industry>{const fields=overlap(prefs.fields,item.stemFields),work=overlap(prefs.work,item.careerFunctions),industries=prefs.industries.includes(item.name)?[item.name]:[],score=fields.length*4+work.length*2+industries.length*5;return {item,score,label:label(score),reasons:[...industries,...fields,...work].slice(0,4)};}
export function scoreInsight(item:Insight,prefs:Preferences):Match<Insight>{const values=[...prefs.fields,...prefs.work,...prefs.industries,...prefs.locations],reasons=overlap(values,item.tags),score=reasons.length*3;return {item,score,label:label(score),reasons:reasons.slice(0,4)};}
export function rankMatches<T>(items:T[],scorer:(item:T,prefs:Preferences)=>Match<T>,prefs:Preferences){return items.map(item=>scorer(item,prefs)).sort((a,b)=>b.score-a.score);}
