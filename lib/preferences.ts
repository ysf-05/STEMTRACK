import type { EducationStage, Preferences, WorkStyle } from '@/data/types';

export const PREFERENCES_KEY='stemtrack-preferences-v1';
export const LEGACY_PREFERENCES_KEY='orbital-preferences';
export const PREFERENCES_EVENT='stemtrack-preferences-changed';
export const emptyPreferences:Preferences={stage:[],undergraduateYears:[],fields:[],work:[],industries:[],locations:[],opportunityTypes:[]};

interface StorageLike {getItem:(key:string)=>string|null;setItem:(key:string,value:string)=>void;removeItem:(key:string)=>void}
const workMap:Record<string,WorkStyle>={'Research & Development':'Discover & Research','Technology':'Build & Engineer','Commercial / Strategy':'Advise & Strategise','Healthcare':'Treat & Care','Data & analytics':'Analyse & Model','Engineering':'Build & Engineer','Sustainability':'Protect & Regulate','Investment / Finance':'Invest & Commercialise'};

function validPreferences(value:unknown):value is Preferences{return typeof value==='object'&&value!==null&&Array.isArray((value as Preferences).stage)&&Array.isArray((value as Preferences).fields);}
export function migrateLegacyPreferences(raw:unknown):Preferences{
  if(!Array.isArray(raw))return emptyPreferences;
  const arrays=raw.map(value=>Array.isArray(value)?value.filter((item):item is string=>typeof item==='string'):[]);
  return {stage:(arrays[0]??[]) as EducationStage[],undergraduateYears:[],fields:arrays[1]??[],work:(arrays[2]??[]).map(value=>workMap[value]??value) as WorkStyle[],industries:arrays[3]??[],locations:arrays[4]??[],opportunityTypes:arrays[5]??[]};
}
export function loadPreferences(storage?:StorageLike):Preferences|null{
  const store=storage??(typeof window!=='undefined'?window.localStorage:undefined);if(!store)return null;
  try{const current=store.getItem(PREFERENCES_KEY);if(current){const parsed:unknown=JSON.parse(current);return validPreferences(parsed)?{...emptyPreferences,...parsed}:null;}const legacy=store.getItem(LEGACY_PREFERENCES_KEY);if(!legacy)return null;const migrated=migrateLegacyPreferences(JSON.parse(legacy));store.setItem(PREFERENCES_KEY,JSON.stringify(migrated));store.removeItem(LEGACY_PREFERENCES_KEY);return migrated;}catch{return null;}
}
export function savePreferences(preferences:Preferences,storage?:StorageLike){const store=storage??(typeof window!=='undefined'?window.localStorage:undefined);store?.setItem(PREFERENCES_KEY,JSON.stringify(preferences));if(!storage&&typeof window!=='undefined')window.dispatchEvent(new Event(PREFERENCES_EVENT));}
export function clearPreferences(storage?:StorageLike){const store=storage??(typeof window!=='undefined'?window.localStorage:undefined);store?.removeItem(PREFERENCES_KEY);store?.removeItem(LEGACY_PREFERENCES_KEY);if(!storage&&typeof window!=='undefined')window.dispatchEvent(new Event(PREFERENCES_EVENT));}
export function profileValues(preferences:Preferences){return [...preferences.stage,...preferences.undergraduateYears,...preferences.fields,...preferences.work,...preferences.industries,...preferences.locations,...preferences.opportunityTypes];}
