'use client';
import { useMemo, useSyncExternalStore } from 'react';
import {
  loadPreferences,
  PREFERENCES_KEY,
  LEGACY_PREFERENCES_KEY,
  PREFERENCES_EVENT,
} from '@/lib/preferences';

function subscribe(notify: () => void) {
  window.addEventListener(PREFERENCES_EVENT, notify);
  window.addEventListener('storage', notify);
  return () => {
    window.removeEventListener(PREFERENCES_EVENT, notify);
    window.removeEventListener('storage', notify);
  };
}
function snapshot() {
  try {
    return (
      localStorage.getItem(PREFERENCES_KEY) ??
      localStorage.getItem(LEGACY_PREFERENCES_KEY) ??
      ''
    );
  } catch {
    return '';
  }
}
export function useStoredPreferences() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  return useMemo(() => (raw ? loadPreferences() : null), [raw]);
}
