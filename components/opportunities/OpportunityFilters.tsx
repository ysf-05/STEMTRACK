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
  locationMatches,
  opportunityCountries,
} from '@/lib/geography';
import { universityStages } from '@/lib/opportunities/university';
import { filterOpportunities, emptyOpportunityFilters } from '@/lib/filters';
import { opportunityFunction } from '@/lib/opportunities/career-function';
import { X } from 'lucide-react';

const unique = (values: string[]) => [...new Set(values)].sort();
export function OpportunityFilters({
  items,
  filters,
  onChange,
  onClear,
  className = '',
}: {
  items: Opportunity[];
  filters: FilterState;
  onChange: (key: keyof FilterState, value: string) => void;
  onClear: () => void;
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
      status: [
        'Open',
        'Closing soon',
        'Rolling',
        'Deadline not stated',
        'Closed',
      ],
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
  const locationCounts = useMemo(() => {
    const locations = filterOpportunities(items, emptyOpportunityFilters).map(
      opportunityCountries,
    );
    const choices = locationGroups.flatMap(({ region, countries }) => [
      region,
      ...Object.keys(countries),
    ]);
    return new Map(
      choices.map((value) => [
        value,
        locations.filter((codes) => locationMatches(value, codes)).length,
      ]),
    );
  }, [items]);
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
        {active && (
          <button className="text-button" onClick={onClear}>
            Clear all
          </button>
        )}
      </div>
      {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
        <label key={key}>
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
                onClick={() => onChange(key as keyof FilterState, '')}
              >
                {key === 'category' ? (
                  <RoleCategoryLabel category={roleCategoryKey(value)} />
                ) : key === 'location' ? (
                  locationLabel(value)
                ) : (
                  value
                )}
                <X />
              </button>
            ))}
        </div>
      )}
    </aside>
  );
}
