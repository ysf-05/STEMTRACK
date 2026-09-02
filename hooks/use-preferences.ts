'use client';
import { useMemo, useSyncExternalStore } from 'react';
import { loadPreferences } from '@/lib/preferences';

const subscribe=()=>()=>{};
const clientSnapshot=()=>true;
const serverSnapshot=()=>false;
export function useStoredPreferences(){const hydrated=useSyncExternalStore(subscribe,clientSnapshot,serverSnapshot);return useMemo(()=>hydrated?loadPreferences():null,[hydrated]);}
