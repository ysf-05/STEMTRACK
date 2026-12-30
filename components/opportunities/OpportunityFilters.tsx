import {
  roleCategories,
  roleCategoryKey,
  opportunityRoleCategory,
} from '@/lib/opportunities/role-category';
import { RoleCategoryLabel } from './RoleCategoryLabel';
import { useMemo } from 'react';
import type { Opportunity } from '@/data/types';
import { opportunityTypes, undergraduateYears } from '@/data/taxonomies';
import type { OpportunityFilters as FilterState } from '@/lib/filters';
import {
  locationGroups,
  locationLabel,
  opportunityLocationCounts,
} from '@/lib/geography';
import { universityStages } from '@/lib/opportunities/university';
import {
  filterOpportunities,
  emptyOpportunityFilters,
  opportunityStatuses,
  recentAdditionLabel,
  recentVerificationLabel,
  withoutStaleYear,
} from '@/lib/filters';
import { opportunityFunction } from '@/lib/opportunities/career-function';
import { X } from 'lucide-react';

const unique = (values: string[]) => [...new Set(values)].sort();
export function OpportunityFilters({
  items,
  filters,
  onChange,
  className = '',
}: {
  items: Opportunity[];
  filters: FilterState;
  onChange: (key: keyof FilterState, value: string) => void;
  className?: string;
}) {
  const options = useMemo(
    () => ({
      opportunityType: [...opportunityTypes],
      field: unique(items.flatMap((x) => x.stemFields)),
      industry: unique(items.flatMap((x) => x.industries)),
      stage: universityStages,
      year: [...undergraduateYears],
      location: [],
      employer: unique(items.map((x) => x.companyName)),
      careerFunction: unique(items.map(opportunityFunction)),
      category: Object.keys(roleCategories).filter((category) =>
        items.some((item) => opportunityRoleCategory(item) === category),
      ),
      status: opportunityStatuses,
    }),
    [items],
  );
  const labels = {
    opportunityType: 'Opportunity type',
    field: 'STEM field',
    industry: 'Industry',
    stage: 'Education stage',
    year: 'Undergraduate year',
    location: 'Location',
    employer: 'Employer',
    careerFunction: 'Career function',
    category: 'Role category',
    status: 'Deadline / status',
  };
  const locationCounts = useMemo(
    () =>
      opportunityLocationCounts(
        filterOpportunities(items, emptyOpportunityFilters),
      ),
    [items],
  );
  const active = Object.values(filters).some(Boolean);
  return (
    <aside
      className={`opportunity-filters ${className}`}
      aria-label="Opportunity filters"
    >
      <div className="filter-heading">
        <div>
          <p className="eyebrow">REFINE</p>
          <h2>Filter opportunities</h2>
        </div>
      </div>
      {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
        <label key={key} hidden={key === 'year' && !withoutStaleYear(filters.stage, 'x')}>
          {labels[key]}
          <select
            aria-label={labels[key]}
            value={filters[key] ?? ''}
            onChange={(event) => onChange(key, event.target.value)}
          >
            <option value="">All</option>
            {key === 'location'
              ? locationGroups.map((group) => (
                  <optgroup key={group.region} label={group.region}>
                    {[group.region, ...Object.keys(group.countries)].map(
                      (value) => (
                        <option key={value} value={value}>
                          {value === group.region
                            ? 'Any supported country'
                            : locationLabel(value)}{' '}
                          ({locationCounts.get(value) ?? 0})
                        </option>
                      ),
                    )}
                  </optgroup>
                ))
              : options[key].map((value) => (
                  <option key={value} value={value}>
                    {key === 'category'
                      ? roleCategories[roleCategoryKey(value)!]
                      : value}
                  </option>
                ))}
          </select>
        </label>
      ))}
      {active && (
        <div className="active-filter-list">
          {Object.entries(filters)
            .filter(([, value]) => value)
            .map(([key, value]) => (
              <button
                key={key}
                aria-label={
                  'Remove filter: ' +
                  (key === 'category'
                    ? (roleCategories[roleCategoryKey(value)!] ?? value)
                    : key === 'location'
                      ? locationLabel(value)
                      : key === 'verified'
                        ? recentVerificationLabel
                        : key === 'added'
                          ? recentAdditionLabel
                          : value)
                }
                onClick={() => onChange(key as keyof FilterState, '')}
              >
                {key === 'category' ? (
                  <RoleCategoryLabel category={roleCategoryKey(value)} />
                ) : key === 'location' ? (
                  locationLabel(value)
                ) : key === 'verified' ? (
                  recentVerificationLabel
                ) : key === 'added' ? (
                  recentAdditionLabel
                ) : (
                  value
                )}
                <X aria-hidden="true" />
              </button>
            ))}
        </div>
      )}
    </aside>
  );
}
