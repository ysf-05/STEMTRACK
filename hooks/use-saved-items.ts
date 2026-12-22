'use client';

import { useMemo, useSyncExternalStore } from 'react';
import {
  SAVED_ITEMS_EVENT,
  SAVED_ITEMS_KEY,
  parseSavedItems,
} from '@/lib/saved';

const subscribe = (notify: () => void) => {
  window.addEventListener('storage', notify);
  window.addEventListener(SAVED_ITEMS_EVENT, notify);
  return () => {
    window.removeEventListener('storage', notify);
    window.removeEventListener(SAVED_ITEMS_EVENT, notify);
  };
};
const clientSnapshot = () => {
  try {
    return window.localStorage.getItem(SAVED_ITEMS_KEY) ?? '';
  } catch {
    return '';
  }
};
const serverSnapshot = () => '';

export function useSavedItems() {
  const raw = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  return useMemo(() => parseSavedItems(raw), [raw]);
}
