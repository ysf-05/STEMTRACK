'use client';
import { recentlyVerified } from '@/lib/opportunities/freshness';
import { isFinanceEmployer } from '@/lib/opportunities/editorial-exclusions';
import { useMemo, useState } from 'react';
import { useInitialQuery } from '@/hooks/use-initial-query';
import { Search, X } from 'lucide-react';
import { companies } from '@/data/companies';
import {
  employerCountries,
  locationChoice,
  locationGroups,
  locationLabel,
  locationMatches,
  opportunityCountries,
  type CountryCode,
} from '@/lib/geography';
import { industryNames, stemFields } from '@/data/taxonomies';
import { usePublicOpportunities } from '@/components/opportunities/OpportunityDataProvider';
import { isCurrentPublicOpportunity } from '@/lib/opportunities/discovery';
import { CompanyCard } from './CompanyCard';
import { EmptyState } from '@/components/shared/EmptyState';

type FilterKey = 'industry' | 'location' | 'field';
type Sort = 'featured' | 'az' | 'open';
const COMPANY_BATCH_SIZE = 21;

export function CompaniesExplorer() {
  const params = useInitialQuery();
  const opportunities = usePublicOpportunities();
  const hiringCountries = useMemo(() => {
    const byCompany = new Map<string, Set<CountryCode>>();
    for (const item of opportunities) {
      if (!item.companyId || !isCurrentPublicOpportunity(item)) continue;
      const codes = byCompany.get(item.companyId) ?? new Set<CountryCode>();
      for (const code of opportunityCountries(item)) codes.add(code);
      byCompany.set(item.companyId, codes);
    }
    return byCompany;
  }, [opportunities]);
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [filters, setFilters] = useState<Record<FilterKey, string>>({
    industry: params.get('industry') ?? '',
    location: locationChoice(params.get('location') ?? '') ?? '',
    field: params.get('field') ?? '',
  });
  const [sort, setSort] = useState<Sort>(
    params.get('sort') === 'az'
      ? 'az'
      : params.get('sort') === 'featured'
        ? 'featured'
        : 'open',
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
    if (nextSort !== 'open') url.set('sort', nextSort);
    window.history.replaceState(
      window.history.state,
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

  const counts = useMemo(() => {
    const now = new Date();
    const result = new Map<
      string,
      { total: number; fresh: number; students: number }
    >();
    for (const row of opportunities) {
      if (!row.companyId || !isCurrentPublicOpportunity(row)) continue;
      if (
        filters.location &&
        !locationMatches(filters.location, opportunityCountries(row))
      )
        continue;
      if (filters.industry && !row.industries.includes(filters.industry))
        continue;
      if (filters.field && !row.stemFields.includes(filters.field)) continue;
      const facts = result.get(row.companyId) ?? {
        total: 0,
        fresh: 0,
        students: 0,
      };
      facts.total++;
      if (recentlyVerified(row, now)) facts.fresh++;
      if (row.educationStages.includes('Undergraduate')) facts.students++;
      result.set(row.companyId, facts);
    }
    return result;
  }, [opportunities, filters]);
  const result = useMemo(
    () =>
      companies
        .filter(
          (company) =>
            !isFinanceEmployer(company.name) &&
            (!query ||
              [company.name, company.shortDescription, ...company.tags]
                .join(' ')
                .toLowerCase()
                .includes(query.toLowerCase())) &&
            (counts.has(company.id) ||
              !filters.industry ||
              company.industries.includes(filters.industry)) &&
            (!filters.location ||
              locationMatches(filters.location, [
                ...employerCountries(company),
                ...(hiringCountries.get(company.id) ?? []),
              ])) &&
            (counts.has(company.id) ||
              !filters.field ||
              company.stemFields.includes(filters.field)),
        )
        .sort((a, b) =>
          sort === 'open'
            ? (counts.get(b.id)?.fresh ?? 0) - (counts.get(a.id)?.fresh ?? 0) ||
              (counts.get(b.id)?.total ?? 0) - (counts.get(a.id)?.total ?? 0) ||
              a.name.localeCompare(b.name)
            : sort === 'az'
              ? a.name.localeCompare(b.name)
              : Number(b.featured) - Number(a.featured) ||
                a.name.localeCompare(b.name),
        ),
    [query, filters, sort, hiringCountries, counts],
  );
  const active = query || Object.values(filters).some(Boolean);
  const visibleCompanies = result.slice(0, visibleCount);

  return (
    <>
      <section className="pagehero companies-hero">
        <h1>Companies</h1>
        <p>See who’s hiring and explore what each employer does.</p>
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
                {locationGroups.map((group) => (
                  <optgroup key={group.region} label={group.region}>
                    {[group.region, ...Object.keys(group.countries)].map(
                      (value) => (
                        <option key={value} value={value}>
                          {locationLabel(value)}
                        </option>
                      ),
                    )}
                  </optgroup>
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
                <option value="open">Recently verified roles</option>
                <option value="featured">Featured first</option>
                <option value="az">A–Z</option>
              </select>
            </label>
          </div>
          {active && (
            <div className="active-filter-list">
              {query && (
                <button aria-label="Clear company search" onClick={() => updateQuery('')}>
                  <span className="company-query-chip">“{query}”</span>
                  <X aria-hidden="true" />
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
            <CompanyCard
              key={company.id}
              company={company}
              openings={counts.get(company.id)?.total ?? 0}
              intake={counts.get(company.id)}
              query={filters}
            />
          ))}
        </div>
        {visibleCount < result.length && (
          <div className="company-show-more">
            <button
              className="btn"
              onClick={() =>
                setVisibleCount((count) => count + COMPANY_BATCH_SIZE)
              }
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
