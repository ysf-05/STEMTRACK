'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { PublicOpportunity } from '@/data/types';
import { assertPublicSnapshot } from '@/lib/opportunities/record-contract';

type Catalogue = {
  items: PublicOpportunity[] | null;
  load: () => void;
  failed: boolean;
};
const OpportunityDataContext = createContext<Catalogue | null>(null);

async function readCatalogue(): Promise<PublicOpportunity[]> {
  const response = await fetch('/api/catalogue', {
    credentials: 'same-origin',
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw Error('Catalogue unavailable');
  const rows: unknown = await response.json();
  assertPublicSnapshot(rows);
  return rows;
}

export function OpportunityDataProvider({
  items: initial,
  children,
}: {
  items: PublicOpportunity[] | null;
  children: ReactNode;
}) {
  const [items, populate] = useState(initial);
  const [requested, request] = useState(false);
  const [failed, fail] = useState(false);
  const load = useCallback(() => request(true), []);
  useEffect(() => {
    if (items || !requested || failed) return;
    let active = true;
    readCatalogue().then(
      (rows) => {
        if (active) populate(rows);
      },
      () => {
        if (active) fail(true);
      },
    );
    return () => {
      active = false;
    };
  }, [items, requested, failed]);
  return (
    <OpportunityDataContext.Provider value={{ items, load, failed }}>
      {children}
    </OpportunityDataContext.Provider>
  );
}

const empty: PublicOpportunity[] = [];
function useCatalogue(requested: boolean) {
  const state = useContext(OpportunityDataContext);
  if (!state) throw Error('Opportunity data provider is required');
  const { load, items } = state;
  useEffect(() => {
    if (requested && !items) load();
  }, [requested, items, load]);
  return state;
}

export function usePublicOpportunities(requested = true) {
  return useCatalogue(requested).items ?? empty;
}

// On a built page the server sends the frame only. Do not mount forms,
// saved-item reconciliation or filters against a misleading empty catalogue.
export function CatalogueGate({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  const { items, failed } = useCatalogue(true);
  if (items) return children;
  return (
    <section className="station-banner" aria-busy={!failed}>
      <div>
        <h1>{title}</h1>
        {failed ? (
          <p role="alert">
            Opportunities couldn’t load.{' '}
            <button
              type="button"
              className="plain-link"
              onClick={() => window.location.reload()}
            >
              Try again
            </button>
          </p>
        ) : (
          <output>Loading opportunities…</output>
        )}
        <noscript>
          Enable JavaScript to browse the current opportunities.
        </noscript>
      </div>
    </section>
  );
}
