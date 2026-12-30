'use client';

import { useEffect, useRef, useState } from 'react';
import { Bookmark, CheckCircle2 } from 'lucide-react';
import type { SavedEntityType, SavedOpportunitySnapshot } from '@/data/types';
import { isSaved, toggleSavedItem } from '@/lib/saved';
import { useSavedItems } from '@/hooks/use-saved-items';

export function SaveButton({
  type,
  id,
  title,
  snapshot,
}: {
  type: SavedEntityType;
  id: string;
  title: string;
  snapshot?: SavedOpportunitySnapshot;
}) {
  const savedItems = useSavedItems();
  const saved = isSaved(savedItems, type, id);
  const [showFeedback, setShowFeedback] = useState(false);
  const [failure, setFailure] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  return (
    <>
      <button
        className="save-button"
        aria-label={`${saved ? 'Remove' : 'Save'} ${title}`}
        aria-pressed={saved}
        onClick={() => {
          try {
            toggleSavedItem(type, id, undefined, snapshot);
            setFailure(false);
          } catch {
            setFailure(true);
            setShowFeedback(true);
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => setShowFeedback(false), 3600);
            return;
          }
          if (!saved) {
            setShowFeedback(true);
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => setShowFeedback(false), 3000);
          }
        }}
        type="button"
      >
        <Bookmark fill={saved ? 'currentColor' : 'none'} />
        <span>{saved ? 'Saved' : 'Save'}</span>
      </button>
      {showFeedback ? (
        <output className="save-feedback">
          {failure ? (
            <span>
              This browser blocked saving. Allow site storage to use My Track.
            </span>
          ) : (
            <>
              <CheckCircle2 />
              <span>Saved to My Track</span>
            </>
          )}
        </output>
      ) : null}
    </>
  );
}
