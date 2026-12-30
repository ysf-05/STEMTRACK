import type {
  Opportunity,
  SavedEntityType,
  SavedItems,
  SavedOpportunitySnapshot,
} from '../data/types.ts';
import { isPublicOpportunity } from './opportunities/discovery.ts';

export const SAVED_ITEMS_KEY = 'stemtrack-saved-v1';
export const SAVED_ITEMS_EVENT = 'stemtrack-saved-change';
export const emptySavedItems: SavedItems = {
  version: 1,
  careerIds: [],
  companyIds: [],
  insightIds: [],
  opportunityIds: [],
};

const keyFor = (type: SavedEntityType) => `${type}Ids` as const;
const strings = (value: unknown) =>
  Array.isArray(value)
    ? [...new Set(value.filter((item): item is string => typeof item === 'string'))]
    : [];

export function parseSavedItems(raw: string | null): SavedItems {
  if (!raw) return emptySavedItems;
  try {
    const value = JSON.parse(raw) as Partial<SavedItems> | null;
    if (!value || typeof value !== 'object' || Array.isArray(value)) return emptySavedItems;
    return {
      version: 1,
      careerIds: strings(value.careerIds),
      companyIds: strings(value.companyIds),
      insightIds: strings(value.insightIds),
      opportunityIds: strings(value.opportunityIds),
      ...snapshots(value.opportunitySnapshots, strings(value.opportunityIds)),
    };
  } catch {
    return emptySavedItems;
  }
}

const text = (value: unknown) =>
  typeof value === 'string' ? value.slice(0, 200) : '';
function snapshots(value: unknown, ids: string[]) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const kept: Record<string, SavedOpportunitySnapshot> = {};
  for (const id of ids) {
    if (!Object.hasOwn(value, id)) continue;
    const row = (value as Record<string, unknown>)[id];
    if (!row || typeof row !== 'object') continue;
    const { title, companyName, slug } = row as Record<string, unknown>;
    if (text(title))
      kept[id] = {
        title: text(title),
        companyName: text(companyName),
        slug: text(slug),
      };
  }
  return Object.keys(kept).length ? { opportunitySnapshots: kept } : {};
}

/** Saved roles the catalogue no longer lists, with what is known about them. */
export function unlistedSavedOpportunities(
  saved: SavedItems,
  candidates: readonly Opportunity[],
) {
  const listed = new Set(candidates.filter(isPublicOpportunity).map((item) => item.id));
  return [...new Set(saved.opportunityIds)]
    .filter((id) => !listed.has(id))
    .map((id) => ({ id, snapshot: saved.opportunitySnapshots?.[id] }));
}

/** Omit stale/withdrawn/private IDs. Retain still-public closed saves with status. */
export function resolveSavedOpportunities(saved: SavedItems, candidates: readonly Opportunity[]) {
  const publicById = new Map(candidates.filter(isPublicOpportunity).map((item) => [item.id, item]));
  return [...new Set(saved.opportunityIds)].flatMap((id) => {
    const item = publicById.get(id);
    return item ? [item] : [];
  });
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
  snapshot?: SavedOpportunitySnapshot,
  position?: number,
) {
  const current = loadSavedItems(storage);
  const key = keyFor(type);
  const values = current[key];
  const removing = values.includes(id);
  const next = removing
    ? values.filter((value) => value !== id)
    : // Undo puts a role back where it was.
      [...values.slice(0, position ?? values.length), id, ...values.slice(position ?? values.length)];
  const updated: SavedItems = { ...current, [key]: next };
  if (type === 'opportunity') {
    const kept = { ...current.opportunitySnapshots };
    if (removing) delete kept[id];
    else if (snapshot) kept[id] = snapshot;
    if (Object.keys(kept).length) updated.opportunitySnapshots = kept;
    else delete updated.opportunitySnapshots;
  }
  storage.setItem(SAVED_ITEMS_KEY, JSON.stringify(updated));
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(SAVED_ITEMS_EVENT));
  return updated;
}
