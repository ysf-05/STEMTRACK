'use client';
import {recentlyVerified} from '@/lib/opportunities/freshness';

import {
  lazy,
  Suspense,
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useInitialQuery } from '@/hooks/use-initial-query';
import {
  parseMonitoringHeartbeat,
} from '@/lib/opportunities/monitoring';
import { selectOpportunityMatches } from '@/lib/recommendations';
import { SaveSearch } from './SavedSearches';
import { MonitoringStatus } from './MonitoringStatus';
import type { Reading } from '@/lib/opportunities/heartbeat-reader';
import { latestListingVerification } from '@/lib/opportunities/verification-summary';
import {
  roleCategoryKey,
  opportunityRoleCategory,
  roleCategories,
  type RoleCategory,
} from '@/lib/opportunities/role-category';
import { RoleCategoryLabel } from './RoleCategoryLabel';
import { isCurrentPublicOpportunity } from '@/lib/opportunities/discovery';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { AppLink as Link } from '@/components/shared/AppLink';
import { CatalogueStatus, useCatalogue } from './OpportunityDataProvider';
import {
  emptyOpportunityFilters,
  filterOpportunities,
  filtersFromSearchParams,
  filtersToSearchParams,
  recentAdditionLabel,
  recentVerificationLabel,
  sortOpportunities,
  type OpportunityFilters as FilterState,
  type OpportunitySort,
} from '@/lib/filters';
import { useStoredPreferences } from '@/hooks/use-preferences';
import { locationGroups, locationLabel } from '@/lib/geography';
import { opportunityTypes } from '@/data/taxonomies';
import { OpportunityRow } from './OpportunityRow';
import { OpportunityFilters } from './OpportunityFilters';

const ProgrammeWatch = lazy(()=>import('./ProgrammeWatch'));
const pageSize = 30;
const TrackerRow = memo(OpportunityRow);
const subscribe = () => () => {};
const emptyCatalogue: NonNullable<ReturnType<typeof useCatalogue>['items']> = [];
export function OpportunitiesDirectory({
  monitoring,
}: {
  monitoring?: Reading | null;
}) {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  if (process.env.STEMTRACK_BROWSER_CATALOGUE === '1' && !hydrated)
    return (
      <section className="station-banner" aria-busy="true">
        <div>
          <h1>Tracker</h1>
          <CatalogueStatus failed={false} />
        </div>
      </section>
    );
  return <Tracker monitoring={monitoring} />;
}

function Tracker({
  monitoring,
}: {
  monitoring?: Reading | null;
}) {
  const [heartbeat, setHeartbeat] = useState(
    process.env.STEMTRACK_BROWSER_CATALOGUE === '1'
      ? undefined
      : monitoring?.heartbeat ?? null,
  );
  const [previewSnapshot, setPreviewSnapshot] = useState(false);
  const [statusTime, setStatusTime] = useState<Date>();
  const [unavailable, setUnavailable] = useState(monitoring?.unavailable ?? false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (process.env.STEMTRACK_BROWSER_CATALOGUE !== '1' && !attempt) return;
    let active = true;
    let pending = false;
    let recoveryTimer: number | undefined;
    let recoveryScheduled = false;
    let next = 0;
    let controller: AbortController | undefined;
    function failedCheck() {
      if (!active) return;
      setUnavailable(true);
      if (recoveryScheduled) return;
      recoveryScheduled = true;
      recoveryTimer = window.setTimeout(() => {
        if (document.visibilityState === 'visible') void check();
      }, 185_000);
    }
    async function check() {
      if (pending || Date.now() < next) return;
      pending = true;
      controller = new AbortController();
      const timer = window.setTimeout(() => controller?.abort(), 8000);
      next = Date.now() + 60_000;
      try {
        const response = await fetch('/api/catalogue-health', {
          signal: controller.signal,
          cache: 'no-cache',
        });
        const value: unknown = await response.json();
        if (!active) return;
        const reading = parseMonitoringHeartbeat(value);
        if (!response.ok || (value !== null && !reading)) {
          if (reading) setHeartbeat(reading);
          failedCheck();
          return;
        }
        setPreviewSnapshot(response.headers.get('X-STEMTRACK-Catalogue') === 'preview-snapshot');
        setHeartbeat(reading);
        window.clearTimeout(recoveryTimer);
        recoveryScheduled = false;
        setStatusTime(new Date());
        setUnavailable(false);
        next = Date.now() + 600_000;
      } catch {
        failedCheck();
      } finally {
        window.clearTimeout(timer);
        pending = false;
      }
    }
    const resume = () => {
      if (document.visibilityState === 'visible') void check();
    };
    void check();
    document.addEventListener('visibilitychange', resume);
    return () => {
      active = false;
      window.clearTimeout(recoveryTimer);
      controller?.abort();
      document.removeEventListener('visibilitychange', resume);
    };
  }, [attempt]);
  const searchParams = useInitialQuery();
  const preferences = useStoredPreferences();
  const [filters, setFilters] = useState<FilterState>(() =>
    filtersFromSearchParams(new URLSearchParams(searchParams.toString())),
  );
  const [sort, setSort] = useState<OpportunitySort>(() => {
    const value = searchParams.get('sort');
    return value === 'mix' || value === 'relevance' || value === 'deadline'
      ? value
      : 'recent';
  });
  const [personal, setPersonal] = useState(
    () => searchParams.get('matches') === '1',
  );
  const [watch,setWatch]=useState(()=>searchParams.get('view')==='programmes');
  const { items, failed, load } = useCatalogue(!watch);
  const catalogue = items ?? emptyCatalogue;
  const [requestedPage, setPage] = useState(() => {
    const number = Number(searchParams.get('page'));
    return Number.isSafeInteger(number) && number > 0 ? number : 1;
  });
  const [now] = useState(() => new Date());
  const [filtersOpen, setFiltersOpen] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const previousView = useRef({ filters, sort });
  const selected = useMemo(() => {
    if (!personal) return catalogue;
    if (!preferences) return [];
    return selectOpportunityMatches(
      catalogue.filter((o) => isCurrentPublicOpportunity(o, now)),
      preferences,
    ).map((m) => m.item);
  }, [catalogue, now, personal, preferences]);
  const results = useMemo(() => {
    const subset = filterOpportunities(selected, filters, now);
    if (personal && sort === 'relevance') return subset;
    return sortOpportunities(subset, sort, preferences ?? undefined);
  }, [selected, filters, now, sort, preferences, personal]);
  const { latest, warned } = useMemo(() => {
    const visible = catalogue.filter((item) => isCurrentPublicOpportunity(item, now));
    return {
      latest: latestListingVerification(visible, now),
      warned: visible.filter((item) => item.recordKind === 'public' && item.sourceAvailability === 'warning').length,
    };
  }, [catalogue, now]);
  const groups = useMemo(() => {
    const rows = filters.category
      ? filterOpportunities(selected, { ...filters, category: undefined }, now)
      : results;
    const counts = new Map<RoleCategory, number>();
    const fresh = new Map<RoleCategory, number>();
    for (const row of rows) {
      const group = opportunityRoleCategory(row);
      if (group && row.recordKind==='public' && recentlyVerified(row,now)) fresh.set(group,(fresh.get(group)??0)+1);
      if (group) counts.set(group, (counts.get(group) ?? 0) + 1);
    }
    return (Object.keys(roleCategories) as RoleCategory[]).flatMap((key) => {
      const size = counts.get(key) ?? 0;
      return size || key === filters.category
        ? [{ key, size, verified:fresh.get(key)??0, share: size / Math.max(rows.length, 1) }]
        : [];
    });
  }, [selected, filters, now, results]);
  const count = results.length;
  const pages = Math.max(1, Math.ceil(count / pageSize));
  const page = Math.min(pages, requestedPage);
  const active = Object.entries(filters).filter(
    ([key, value]) => key !== 'keyword' && key !== 'verified' && key !== 'added' && value,
  );
  useEffect(() => {
    const params = filtersToSearchParams(filters, sort);
    if (sort === 'recent') params.delete('sort');
    else params.set('sort', sort);
    if (personal) params.set('matches', '1');
    const queryPage = items ? page : requestedPage;
    if (queryPage > 1) params.set('page', String(queryPage));
    if(watch)params.set('view','programmes')
    const query = params.toString();
    window.history.replaceState(
      window.history.state,
      '',
      query ? `/opportunities?${query}` : '/opportunities',
    );
  }, [filters, sort, personal, page, watch, items, requestedPage]);
  useLayoutEffect(() => {
    const previous = previousView.current;
    previousView.current = { filters, sort };
    if (previous.filters === filters && previous.sort === sort) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const headerEnd =
      document.querySelector('.site-header')?.getBoundingClientRect().bottom ??
      0;
    const visibleRows = Array.from(
      list.current?.querySelectorAll<HTMLElement>(':scope > .catalogue-row') ??
        [],
    ).filter((row) => {
      const bounds = row.getBoundingClientRect();
      return bounds.bottom > headerEnd && bounds.top < window.innerHeight;
    });
    const animations = visibleRows.map((row) =>
      row.animate([{ opacity: 0.68 }, { opacity: 1 }], {
        duration: 200,
        easing: 'ease-out',
      }),
    );
    return () => animations.forEach((animation) => animation.cancel());
  }, [filters, sort, personal]);

  const update = (key: keyof FilterState, value: string) => {
    setFilters((current) =>
      key === 'verified' || key === 'added'
        ? { ...current, [key]: value === '7d' ? '7d' : undefined }
        : { ...current, [key]: value },
    );
    setPage(1);
  };
  const clear = () => {
    setPersonal(false);
    setFilters(emptyOpportunityFilters);
    setPage(1);
  };
  const turn = (next: number) => {
    setPage(next);
    heading.current?.focus();
  };
  return (
    <section className="catalogue">
      <header className="catalogue-heading">
        <div>
          <h1 ref={heading} tabIndex={-1}>
            Tracker
          </h1>
          <p>Internships, placements, research and graduate roles.</p>
        </div>
        <Link href="/methodology">How listings are verified</Link>
        {!watch && items && (
          <MonitoringStatus
            previewSnapshot={previewSnapshot}
            unavailable={unavailable}
            retry={() => retry(n => n + 1)}
            heartbeat={heartbeat}
            verifiedAt={latest}
            warned={warned}
            now={statusTime ?? now}
          />
        )}
      </header>
      <div className="tracker-scope">
        <button
          aria-pressed={!personal && !watch}
          onClick={() => {
            setPage(1);
            setWatch(false);
            setPersonal(false);
            setSort('recent');
          }}
        >
          All opportunities
        </button>
        <button aria-pressed={watch} onClick={()=>setWatch(true)}>Programme watch</button>
        {preferences?.stage.length ? (
          <button
            aria-pressed={personal && !watch}
            onClick={() => {
              setPage(1);
              setWatch(false);
              setPersonal(true);
              setSort('relevance');
              update('status', '');
            }}
          >
            My matches
          </button>
        ) : (
          <Link href="/personalise">Find my matches →</Link>
        )}
        {personal && !watch && <Link href="/personalise">Edit preferences</Link>}
      </div>
      {watch ? (
        <Suspense fallback={<output>Loading programmes…</output>}><ProgrammeWatch /></Suspense>
      ) : !items ? (
        <div className="station-empty" aria-busy={!failed}>
          <CatalogueStatus failed={failed} onRetry={() => load(true)} />
        </div>
      ) : <>
      <div className="catalogue-toolbar">
        <label className="catalogue-search">
          <Search size={17} />
          <span className="sr-only">Search opportunities</span>
          <input
            value={filters.keyword}
            onChange={(event) => update('keyword', event.target.value)}
            placeholder="Role, skill or company"
          />
        </label>
        <label className="catalogue-quick-filter">
          <span className="sr-only">Country or region</span>
          <select
            value={filters.location}
            onChange={(event) => update('location', event.target.value)}
          >
            <option value="">All locations</option>
            {locationGroups.map((group) => (
              <optgroup key={group.region} label={group.region}>
                <option value={group.region}>All {group.region}</option>
                {Object.entries(group.countries).map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="catalogue-quick-filter">
          <span className="sr-only">Programme type</span>
          <select
            value={filters.opportunityType}
            onChange={(event) => update('opportunityType', event.target.value)}
          >
            <option value="">All programmes</option>
            {opportunityTypes
              .filter((type) =>
                catalogue.some((row) => row.opportunityType === type),
              )
              .map((type) => (
                <option key={type}>{type}</option>
              ))}
          </select>
        </label>
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => {
            setFiltersOpen(true);
            drawer.current?.showModal();
          }}
        >
          <SlidersHorizontal size={16} /> Filters
          {active.length > 0 && <span> ({active.length})</span>}
        </button>
        <label>
          <span className="sr-only">Sort opportunities</span>
          <select
            value={sort}
            onChange={(event) => {
              setSort(event.target.value as OpportunitySort);
              setPage(1);
            }}
          >
            <option value="recent">Newest first</option>
            <option value="mix">Employer mix</option>
            <option value="relevance">Best match</option>
            <option value="deadline">Deadline soonest</option>
          </select>
        </label>
      </div>
      {(groups.length > 1 || filters.category) && (
        <fieldset
          className="role-lens"
          aria-label="Filter matches by role category"
        >
          {groups.map(({ key, size, share, verified }) => (
            <button
              type="button"
              key={key}
              data-role-category={key}
              aria-pressed={key === filters.category}
              onClick={() =>
                update('category', key === filters.category ? '' : key)
              }
            >
              <span>{roleCategories[key]}</span>
              <strong>{size}</strong>
              <i aria-hidden="true">
                <span style={{ transform: 'scaleX(' + share + ')' }} />
              </i>
              {!filters.verified && <small>{verified} verified in 7 days</small>}
            </button>
          ))}
        </fieldset>
      )}
      <div className="catalogue-summary">
        <strong aria-live="polite" aria-atomic="true">
          <span className="catalogue-count-change" key={count}>
            {count} {count === 1 ? 'opportunity' : 'opportunities'}
          </span>
        </strong>
        <button className="recent-checks" aria-pressed={!!filters.added} onClick={() => update('added', filters.added ? '' : '7d')}>
          {recentAdditionLabel}
        </button>
        <button className="recent-checks" aria-pressed={!!filters.verified} onClick={() => update('verified', filters.verified ? '' : '7d')}>
          {recentVerificationLabel}
        </button>
        {active.map(([key, value]) => (
          <button
            type="button"
            key={key}
            onClick={() => update(key as keyof FilterState, '')}
          >
            {key === 'category' ? (
              <RoleCategoryLabel category={roleCategoryKey(value)} />
            ) : key === 'location' ? (
              locationLabel(value)
            ) : (
              value
            )}
            <X size={13} />
          </button>
        ))}
        {(active.length > 0 || filters.keyword || filters.verified || filters.added) && (
          <button type="button" onClick={clear}>
            Clear all
          </button>
        )}
        {!personal && (
          <SaveSearch filters={filters} sort={sort} results={results} />
        )}
      </div>
      <div
        className="catalogue-list"
        aria-label="Opportunity results"
        ref={list}
      >
        {count > 0 && (
          <div className="catalogue-column-labels" aria-hidden="true">
            <span>Employer</span>
            <span>Role</span>
            <span>Location / type</span>
            <span>Eligibility</span>
            <span>Recency</span>
            <span>Actions</span>
          </div>
        )}
        {results
          .slice((page - 1) * pageSize, page * pageSize)
          .map((opportunity) => (
            <TrackerRow
              key={opportunity.id}
              opportunity={opportunity}
              now={now}
              showDeadline={!!opportunity.deadline}
            />
          ))}
        {!count && (
          <div className="empty">
            <h2>
              {personal && !preferences?.stage.length
                ? 'Choose a stage and subject in Path Finder to see matches'
                : 'No matching opportunities'}
            </h2>
            <button className="btn" onClick={clear}>
              Clear filters
            </button>
          </div>
        )}
      </div>
      {pages > 1 && (
        <nav
          className="catalogue-pagination"
          aria-label="Opportunity result pages"
        >
          <button
            type="button"
            disabled={page === 1}
            onClick={() => turn(page - 1)}
          >
            Previous
          </button>
          <span>
            Page {page} of {pages}
          </span>
          <button
            type="button"
            disabled={page === pages}
            onClick={() => turn(page + 1)}
          >
            Next
          </button>
        </nav>
      )}
      <dialog
        ref={drawer}
        onClose={() => setFiltersOpen(false)}
        className="catalogue-filter-dialog"
        aria-label="Opportunity filters"
      >
        <button
          className="filter-drawer__close"
          onClick={() => drawer.current?.close()}
          aria-label="Close filters"
        >
          <X />
        </button>
        {filtersOpen && (
          <OpportunityFilters
            items={selected}
            filters={filters}
            onChange={update}
            onClear={clear}
          />
        )}
        <button className="btn" onClick={() => drawer.current?.close()}>
          Show {count} results
        </button>
      </dialog></>}
    </section>
  );
}
