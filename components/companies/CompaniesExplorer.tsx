'use client';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { companies } from '@/data/companies';
import { industryNames, locations, stemFields } from '@/data/taxonomies';
import { CompanyCard } from './CompanyCard';
import { EmptyState } from '@/components/shared/EmptyState';

type FilterKey = 'industry' | 'location' | 'field';
type Sort = 'featured' | 'az';
const COMPANY_BATCH_SIZE = 21;

export function CompaniesExplorer() {
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [filters, setFilters] = useState<Record<FilterKey, string>>({
    industry: params.get('industry') ?? '',
    location: params.get('location') ?? '',
    field: params.get('field') ?? '',
  });
  const [sort, setSort] = useState<Sort>(
    params.get('sort') === 'az' ? 'az' : 'featured',
  );
  const [visibleCount, setVisibleCount] = useState(COMPANY_BATCH_SIZE);

  const syncUrl = (
    nextQuery: string,
    nextFilters: Record<FilterKey, string>,
    nextSort: Sort,
  ) => {
    const url = new URLSearchParams();
    if (nextQuery) url.set('q', nextQuery);
    for (const [name, selected] of Object.entries(nextFilters))
      if (selected) url.set(name, selected);
    if (nextSort !== 'featured') url.set('sort', nextSort);
    window.history.replaceState(
      {},
      '',
      url.toString() ? `/companies?${url}` : '/companies',
    );
  };
  const update = (key: FilterKey, value: string) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    setVisibleCount(COMPANY_BATCH_SIZE);
    syncUrl(query, next, sort);
  };
  const updateQuery = (value: string) => {
    setQuery(value);
    setVisibleCount(COMPANY_BATCH_SIZE);
    syncUrl(value, filters, sort);
  };
  const updateSort = (value: Sort) => {
    setSort(value);
    setVisibleCount(COMPANY_BATCH_SIZE);
    syncUrl(query, filters, value);
  };
  const clear = () => {
    const next = { industry: '', location: '', field: '' };
    setQuery('');
    setFilters(next);
    setVisibleCount(COMPANY_BATCH_SIZE);
    syncUrl('', next, sort);
  };

  const result = useMemo(
    () =>
      companies
        .filter(
          (company) =>
            (!query ||
              [company.name, company.shortDescription, ...company.tags]
                .join(' ')
                .toLowerCase()
                .includes(query.toLowerCase())) &&
            (!filters.industry ||
              company.industries.includes(filters.industry)) &&
            (!filters.location ||
              company.locations.includes(
                filters.location as (typeof company.locations)[number],
              )) &&
            (!filters.field || company.stemFields.includes(filters.field)),
        )
        .sort((a, b) =>
          sort === 'az'
            ? a.name.localeCompare(b.name)
            : Number(b.featured) - Number(a.featured) ||
              a.name.localeCompare(b.name),
        ),
    [query, filters, sort],
  );
  const active = query || Object.values(filters).some(Boolean);
  const visibleCompanies = result.slice(0, visibleCount);

  return (
    <>
      <section className="pagehero companies-hero">
        <p className="eyebrow">STEMTRACK EMPLOYER DISCOVERY</p>
        <h1>Find companies doing work you care about.</h1>
        <p>
          Search by sector, place or STEM background, then open a profile to see
          the kinds of work each employer does.
        </p>
      </section>
      <section
        className="company-directory company-directory--unified"
        aria-label="Employer directory"
      >
        <div className="company-discovery-toolbar">
          <label className="company-search">
            <Search />
            <span className="sr-only">Search companies</span>
            <input
              value={query}
              onChange={(event) => updateQuery(event.target.value)}
              placeholder="Search company, sector or function"
            />
          </label>
          <div className="company-filter-selects">
            <label>
              Industry
              <select
                aria-label="Filter companies by industry"
                value={filters.industry}
                onChange={(event) => update('industry', event.target.value)}
              >
                <option value="">All industries</option>
                {industryNames.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              Location
              <select
                aria-label="Filter companies by location"
                value={filters.location}
                onChange={(event) => update('location', event.target.value)}
              >
                <option value="">All locations</option>
                {locations.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              STEM background
              <select
                aria-label="Filter companies by STEM background"
                value={filters.field}
                onChange={(event) => update('field', event.target.value)}
              >
                <option value="">All backgrounds</option>
                {stemFields.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="company-directory__meta">
            <b>
              Showing {Math.min(visibleCount, result.length)} of {result.length}{' '}
              employers
            </b>
            <label>
              Order
              <select
                aria-label="Order companies"
                value={sort}
                onChange={(event) => updateSort(event.target.value as Sort)}
              >
                <option value="featured">Featured first</option>
                <option value="az">A–Z</option>
              </select>
            </label>
          </div>
          {active && (
            <div className="active-filter-list">
              {query && (
                <button onClick={() => updateQuery('')}>
                  “{query}”<X />
                </button>
              )}
              {Object.entries(filters)
                .filter(([, value]) => value)
                .map(([key, value]) => (
                  <button
                    key={key}
                    onClick={() => update(key as FilterKey, '')}
                  >
                    {value}
                    <X />
                  </button>
                ))}
              <button className="clear-all" onClick={clear}>
                Clear all
              </button>
            </div>
          )}
        </div>
        <div className="company-grid">
          {visibleCompanies.map((company) => (
            <CompanyCard key={company.id} company={company} />
          ))}
        </div>
        {visibleCount < result.length && (
          <div className="company-show-more">
            <button
              className="btn"
              onClick={() => setVisibleCount((count) => count + COMPANY_BATCH_SIZE)}
            >
              Show more employers
            </button>
            <span>{result.length - visibleCount} remaining</span>
          </div>
        )}
        {result.length === 0 && (
          <EmptyState
            action={
              <button className="btn" onClick={clear}>
                Clear filters
              </button>
            }
          />
        )}
      </section>
    </>
  );
}
