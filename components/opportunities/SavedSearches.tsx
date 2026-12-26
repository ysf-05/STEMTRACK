'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRight, ListPlus, Check, Trash2 } from 'lucide-react';
import { AppLink } from '@/components/shared/AppLink';
import {
  filterOpportunities,
  filtersFromSearchParams,
  filtersToSearchParams,
  recentVerificationLabel,
  recentAdditionLabel,
  type OpportunityFilters,
  type OpportunitySort,
} from '@/lib/filters';
import { locationLabel } from '@/lib/geography';
import { useCatalogue } from './OpportunityDataProvider';

const key = 'stemtrack:searches:v1';
type Search = { query: string; seen: string[] };
const limit = 10;
function read() {
  try {
    const items: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(items))
      return items
        .filter(
          (item): item is Search =>
            typeof item?.query === 'string' &&
            Array.isArray(item.seen) &&
            item.seen.every((s: unknown) => typeof s === 'string'),
        )
        .slice(0, limit)
        .map((entry) => {
          // Earlier versions omitted the default relevance sort.
          const params = new URLSearchParams(entry.query);
          if (!params.has('sort')) params.set('sort', 'relevance');
          return { ...entry, query: params.toString() };
        });
  } catch {
    /* Saving reports unavailable storage below. */
  }
  return [];
}
function useSearches() {
  const [items, setItems] = useState<Search[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    const sync = () => setItems(read());
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener('pageshow', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('pageshow', sync);
    };
  }, []);
  function write(query: string, seen?: string[]) {
    const next = read().filter((item) => item.query !== query);
    if (seen) next.unshift({ query, seen });
    if (next.length > limit) {
      setError('Remove a search in My Track before saving another.');
      return;
    }
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setItems(next);
      setError('');
    } catch {
      setError('This browser could not save searches.');
    }
  }
  return { items, error, write };
}

export function SaveSearch({
  filters,
  sort,
  results,
}: {
  filters: OpportunityFilters;
  sort: OpportunitySort;
  results: { id: string }[];
}) {
  const { items, error, write } = useSearches();
  const query = filtersToSearchParams(filters, sort).toString();
  const saved = items.some((item) => item.query === query);
  if (!Object.values(filters).some(Boolean)) return null;
  return (
    <div className="watch-search">
      <button
        type="button"
        aria-pressed={saved}
        onClick={() =>
          write(query, saved ? undefined : results.map((r) => r.id))
        }
      >
        {saved ? <Check size={15} /> : <ListPlus size={16} />}
        {saved ? 'Search saved' : 'Save search'}
      </button>
      {saved && (
        <AppLink href="/my-track">
          My Track <ArrowUpRight size={14} />
        </AppLink>
      )}
      {error && <span role="alert">{error}</span>}
    </div>
  );
}

export function SavedSearches() {
  const { items, error, write } = useSearches();
  const { items: catalogue, failed } = useCatalogue(items.length > 0);
  if (!items.length) return null;
  return (
    <section className="track-module search-shelf">
      <h2>Saved searches</h2>
      {catalogue ? (
        <p>New matches appear here when you return on this browser.</p>
      ) : (
        <p>{failed ? 'New matches are unavailable right now.' : 'Checking for new matches…'}</p>
      )}
      {error && <p role="alert">{error}</p>}
      {items.map(({ query, seen }) => {
        const params = new URLSearchParams(query);
        const filters = filtersFromSearchParams(params);
        const label = Array.from(params.entries())
          .filter(([k]) => k !== 'sort')
          .map(([k, v]) => k === 'location' ? locationLabel(v) : k === 'verified' && v === '7d' ? recentVerificationLabel : k === 'added' && v === '7d' ? recentAdditionLabel : v)
          .join(' · ');
        const rows = catalogue ? filterOpportunities(catalogue, filters) : null;
        const previous = new Set(seen);
        const added = rows?.filter((row) => !previous.has(row.id)) ?? [];
        return (
          <div key={query} className="search-watch">
            <AppLink href={'/opportunities?' + query}>
              {label}
              <ArrowUpRight size={16} />
            </AppLink>
            {rows && <span>
              {rows.length} {rows.length === 1 ? 'match' : 'matches'}
            </span>}
            <button
              type="button"
              aria-label={'Remove search ' + label}
              onClick={() => write(query)}
            >
              <Trash2 size={16} />
            </button>
            {rows && added.length > 0 && (
              <details>
                <summary>{added.length} new since last check</summary>
                {added.map((row) => (
                  <AppLink key={row.id} href={'/opportunities/' + row.slug}>
                    {row.companyName} · {row.title}
                  </AppLink>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    write(
                      query,
                      rows.map((r) => r.id),
                    )
                  }
                >
                  Mark as seen
                </button>
              </details>
            )}
          </div>
        );
      })}
    </section>
  );
}
