import type { SavedEntityType, SavedItems } from '../data/types.ts';

export const SAVED_ITEMS_KEY = 'stemtrack-saved-v1';
export const SAVED_ITEMS_EVENT = 'stemtrack-saved-change';
export const emptySavedItems: SavedItems = {
  version: 1,
  careerIds: [],
  companyIds: [],
  insightIds: [],
};

const keyFor = (type: SavedEntityType) => `${type}Ids` as const;
const strings = (value: unknown) =>
  Array.isArray(value)
    ? [...new Set(value.filter((item): item is string => typeof item === 'string'))]
    : [];

export function parseSavedItems(raw: string | null): SavedItems {
  if (!raw) return emptySavedItems;
  try {
    const value = JSON.parse(raw) as Partial<SavedItems>;
    return {
      version: 1,
      careerIds: strings(value.careerIds),
      companyIds: strings(value.companyIds),
      insightIds: strings(value.insightIds),
    };
  } catch {
    return emptySavedItems;
  }
}

export function loadSavedItems(storage: Pick<Storage, 'getItem'> = window.localStorage) {
  return parseSavedItems(storage.getItem(SAVED_ITEMS_KEY));
}

export function isSaved(saved: SavedItems, type: SavedEntityType, id: string) {
  return saved[keyFor(type)].includes(id);
}

export function toggleSavedItem(
  type: SavedEntityType,
  id: string,
  storage: Pick<Storage, 'getItem' | 'setItem'> = window.localStorage,
) {
  const current = loadSavedItems(storage);
  const key = keyFor(type);
  const values = current[key];
  const next = values.includes(id)
    ? values.filter((value) => value !== id)
    : [...values, id];
  const updated = { ...current, [key]: next };
  storage.setItem(SAVED_ITEMS_KEY, JSON.stringify(updated));
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(SAVED_ITEMS_EVENT));
  return updated;
}
