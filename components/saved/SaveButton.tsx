'use client';

import { Bookmark } from 'lucide-react';
import type { SavedEntityType } from '@/data/types';
import { isSaved, toggleSavedItem } from '@/lib/saved';
import { useSavedItems } from '@/hooks/use-saved-items';

export function SaveButton({ type, id, title }: { type: SavedEntityType; id: string; title: string }) {
  const savedItems = useSavedItems();
  const saved = isSaved(savedItems, type, id);
  return (
    <button
      className="save-button"
      aria-label={`${saved ? 'Remove' : 'Save'} ${title}`}
      aria-pressed={saved}
      onClick={() => toggleSavedItem(type, id)}
      type="button"
    >
      <Bookmark fill={saved ? 'currentColor' : 'none'} />
      <span>{saved ? 'Saved' : 'Save'}</span>
    </button>
  );
}
