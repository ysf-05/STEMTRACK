'use client';

import { useEffect, useRef, useState } from 'react';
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
import { roleCategories, roleCategoryKey } from '@/lib/opportunities/role-category';
import { useCatalogue } from './OpportunityDataProvider';

const key = 'stemtrack:searches:v1';
type Search = { query: string; seen: string[] };
const limit = 10;
const maxQuery = 500;
function read() {
  try {
    const items: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(items))
      return items
        .filter(
          (item): item is Search =>
            typeof item?.query === 'string' &&
            item.query.length <= maxQuery &&
            Array.isArray(item.seen) &&
            item.seen.every((s: unknown) => typeof s === 'string'),
        )
        .map((entry) => {
          // Earlier versions omitted the default relevance sort.
          const params = new URLSearchParams(entry.query);
          if (!params.has('sort')) params.set('sort', 'relevance');
          return { ...entry, query: params.toString() };
        })
        // Hand-edited or corrupt entries name no filter this app understands.
        .filter(
          (entry, index, all) =>
            Object.values(
              filtersFromSearchParams(new URLSearchParams(entry.query)),
            ).some(Boolean) &&
            all.findIndex((other) => other.query === entry.query) === index,
        )
        .slice(0, limit);
  } catch {
    /* Saving reports unavailable storage below. */
  }
  return [];
}
function useSearches() {
  const [items, setItems] = useState<Search[]>([]);
  const [error, setError] = useState('');
  const [removed, setRemoved] = useState<{
    entry: Search;
    position: number;
  } | null>(null);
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
    const current = read();
    const position = current.findIndex((item) => item.query === query);
    const next = current.filter((item) => item.query !== query);
    // Marking as seen keeps the search where it was in the list.
    if (seen) next.splice(position < 0 ? 0 : position, 0, { query, seen });
    if (seen && query.length > maxQuery) {
      setError('This search is too long to save. Shorten the keywords.');
      return;
    }
    if (next.length > limit) {
      setError('You have 10 saved searches. Remove one in My Track first.');
      return;
    }
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setItems(next);
      setError('');
      setRemoved(!seen && position >= 0 ? { entry: current[position], position } : null);
    } catch {
      setError('This browser could not save searches.');
    }
  }
  function restore() {
    if (!removed) return;
    const next = read().filter((item) => item.query !== removed.entry.query);
    next.splice(removed.position, 0, removed.entry);
    try {
      localStorage.setItem(key, JSON.stringify(next.slice(0, limit)));
      setItems(next.slice(0, limit));
      setRemoved(null);
    } catch {
      setError('This browser could not save searches.');
    }
  }
  return { items, error, write, removed, restore, dismiss: () => setRemoved(null) };
}

function searchLabel(filters: OpportunityFilters) {
  return (Object.entries(filters) as [keyof OpportunityFilters, string][])
    .filter(([, value]) => value)
    .map(([key, value]) =>
      key === 'location'
        ? locationLabel(value)
        : key === 'verified'
          ? recentVerificationLabel
          : key === 'added'
            ? recentAdditionLabel
            : key === 'category'
              ? (roleCategories[roleCategoryKey(value)!] ?? value)
              : value,
    )
    .join(' · ');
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
  const { items, error, write, removed, restore, dismiss } = useSearches();
  const { items: catalogue, failed } = useCatalogue(items.length > 0);
  const undo = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (removed) undo.current?.focus();
  }, [removed]);
  if (!items.length && !removed) return null;
  return (
    <section className="track-module search-shelf">
      <h2 ref={heading} tabIndex={-1}>
        Saved searches
      </h2>
      <output className="undo-notice" hidden={!removed}>
        {removed && (
          <>
            <span>
              Removed the search{' '}
              <b>
                {searchLabel(
                  filtersFromSearchParams(
                    new URLSearchParams(removed.entry.query),
                  ),
                )}
              </b>
              .
            </span>
            <button
              ref={undo}
              type="button"
              className="btn"
              onClick={() => {
                restore();
                heading.current?.focus();
              }}
            >
              Undo
            </button>
            <button
              type="button"
              className="text-button"
              onClick={() => {
                dismiss();
                heading.current?.focus();
              }}
            >
              Dismiss
            </button>
          </>
        )}
      </output>
      {!items.length ? null : catalogue ? (
        <p>New matches appear here when you return on this browser.</p>
      ) : (
        <p>{failed ? 'New matches are unavailable right now.' : 'Checking for new matches…'}</p>
      )}
      {error && <p role="alert">{error}</p>}
      {items.map(({ query, seen }) => {
        const params = new URLSearchParams(query);
        const filters = filtersFromSearchParams(params);
        const label = searchLabel(filters);
        const rows = catalogue ? filterOpportunities(catalogue, filters) : null;
        const previous = new Set(seen);
        const added = rows?.filter((row) => !previous.has(row.id)) ?? [];
        return (
          <div key={query} className="search-watch">
            <AppLink href={'/opportunities?' + query}>
              <span className="search-watch__label">{label}</span>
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
              <Trash2 size={16} aria-hidden="true" />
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
