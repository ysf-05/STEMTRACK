'use client';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

// CatalogueGate mounts these forms in the browser. Pre-rendered Vinext router
// state describes the query-free build URL, not the student's actual deep link.
export function useInitialQuery() {
  const route = useSearchParams();
  const [initial] = useState(
    () =>
      new URLSearchParams(
        process.env.STEMTRACK_BROWSER_CATALOGUE === '1' &&
          typeof window !== 'undefined'
          ? window.location.search
          : route.toString(),
      ),
  );
  return initial;
}
