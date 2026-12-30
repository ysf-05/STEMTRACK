'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from 'react';
import type { PublicOpportunity } from '@/data/types';
import { assertPublicSnapshot } from '@/lib/opportunities/record-contract';

type Catalogue = {
  items: PublicOpportunity[] | null;
  load: (retry?: boolean) => void;
  failed: boolean;
  /** A retry just failed; wait before sending another request. */
  cooling: boolean;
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
  const [failed, fail] = useState(false);
  const [cooling, cool] = useState(false);
  const failures = useRef(0);
  const cooldown = useRef<number>(undefined);
  const pending = useRef(false);
  const checked = useRef(0);
  const load = useCallback((retry = false) => {
    // Revalidate on use, never poll a hidden tab or block an in-session switch.
    if (
      initial ||
      pending.current ||
      (retry && cooldown.current !== undefined) ||
      (!retry && Date.now() - checked.current < 60_000)
    )
      return;
    pending.current = true;
    if (retry) fail(false);
    readCatalogue()
      .then(
        (rows) => {
          failures.current = 0;
          populate(rows);
          fail(false);
        },
        () => {
          fail(true);
          if (!retry) return;
          // Repeated clicks during an outage must not hammer the catalogue.
          const wait = Math.min(15_000, 2000 * 2 ** failures.current++);
          cool(true);
          cooldown.current = window.setTimeout(() => {
            cooldown.current = undefined;
            cool(false);
          }, wait);
        },
      )
      .finally(() => {
        checked.current = Date.now();
        pending.current = false;
      });
  }, [initial]);

  useEffect(() => () => window.clearTimeout(cooldown.current), []);
  useEffect(() => {
    if (initial || !items) return;
    function resume() {
      if (document.visibilityState === 'visible') load();
    }
    document.addEventListener('visibilitychange', resume);
    return () => document.removeEventListener('visibilitychange', resume);
  }, [initial, items, load]);
  return (
    <OpportunityDataContext.Provider value={{ items, load, failed, cooling }}>
      {children}
    </OpportunityDataContext.Provider>
  );
}

const empty: PublicOpportunity[] = [];
export function useCatalogue(requested: boolean) {
  const state = useContext(OpportunityDataContext);
  if (!state) throw Error('Opportunity data provider is required');
  const { load } = state;
  useEffect(() => {
    if (requested) load();
  }, [requested, load]);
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
  const { items, failed, load } = useCatalogue(true);
  if (items) return children;
  return (
    <section className="station-banner" aria-busy={!failed}>
      <div>
        <h1>{title}</h1>
        <CatalogueStatus failed={failed} onRetry={() => load(true)} />
      </div>
    </section>
  );
}

export function CatalogueStatus({
  failed,
  onRetry,
}: {
  failed: boolean;
  onRetry?: () => void;
}) {
  const cooling = useContext(OpportunityDataContext)?.cooling ?? false;
  return (
    <>
      {failed ? (
        <p role="alert">
          Opportunities couldn’t load.{' '}
          <button
            type="button"
            className="plain-link"
            aria-disabled={cooling}
            onClick={cooling ? undefined : (onRetry ?? (() => window.location.reload()))}
          >
            Try again
          </button>
          {cooling && <span className="sr-only"> Retrying is paused briefly.</span>}
        </p>
      ) : (
        <output>Loading opportunities…</output>
      )}
      <noscript>
        Enable JavaScript to browse the current opportunities.
      </noscript>
    </>
  );
}
