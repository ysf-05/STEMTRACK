'use client';
import {thisWeek} from '@/lib/opportunities/freshness';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AppLink as Link } from '@/components/shared/AppLink';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BriefcaseBusiness,
  ChevronDown,
  Clock3,
  Compass,
  FlaskConical,
  GraduationCap,
  MapPin,
  Search,
  Sparkles,
  Shuffle,
  X,
} from 'lucide-react';
import {
  useCatalogue,
  CatalogueStatus,
} from '@/components/opportunities/OpportunityDataProvider';
import { useStoredPreferences } from '@/hooks/use-preferences';
import { useSavedItems } from '@/hooks/use-saved-items';
import { locationGroups, locationLabel } from '@/lib/geography';
import {
  emptyOpportunityFilters,
  filterOpportunities,
  filtersToSearchParams,
  mixEmployers,
  sortOpportunities,
} from '@/lib/filters';
import { selectOpportunityMatches } from '@/lib/recommendations';
import { DailyGames } from '@/components/games/DailyGames';

import { opportunityLocationCounts } from '@/lib/geography';
import { RoleFeed } from './HomeOpportunities';

const types = [
  ['Internships', 'Internship', BriefcaseBusiness],
  ['Placements', 'Industrial placement', Compass],
  ['Graduate roles', 'Graduate role', GraduationCap],
  ['Research', 'Research placement', FlaskConical],
] as const;
const tabs = [
  ['Employer mix', Shuffle],
  ['Latest', null],
  ['For you', Sparkles],
  ['Deadlines', Clock3],
  ['Saved', Bookmark],
] as const;
function useTrailImage() {
  const trail = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const node = trail.current;
    if (!node) return;
    function show() {
      node?.style.setProperty('--trail-image', 'url(/switchbacks.webp)');
    }
    if (!('IntersectionObserver' in window)) return show();
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          show();
          observer.disconnect();
        }
      },
      { rootMargin: '300px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return trail;
}

export function Home() {
  const trail = useTrailImage();
  const { items, failed } = useCatalogue(true);
  const catalogue = useMemo(() => items ?? [], [items]),
    profile = useStoredPreferences(),
    saved = useSavedItems();
  const [now] = useState(() => new Date());
  const [keyword, query] = useState(''),
    [location, locate] = useState(''),
    [opportunityType, pick] = useState('');
  const [tab, view] = useState<string>('');
  const current = tab || (profile?.stage.length ? 'For you' : 'Employer mix');
  const active = useMemo(
    () =>
      sortOpportunities(
        filterOpportunities(catalogue, emptyOpportunityFilters, now),
        'recent',
      ),
    [catalogue, now],
  );
  const added = useMemo(()=>active.filter(row=>thisWeek(row.dateAdded,now)).length,[active,now]);
  const { employers, counts } = useMemo(
    () => ({
      employers: new Set(active.map((r) => r.companyName)).size,
      counts: opportunityLocationCounts(active),
    }),
    [active],
  );
  const filtered = useMemo(
    () =>
      !keyword && !location && !opportunityType
        ? active
        : filterOpportunities(
            active,
            { ...emptyOpportunityFilters, keyword, location, opportunityType },
            now,
          ),
    [active, keyword, location, opportunityType, now],
  );
  const matches = useMemo(
    () =>
      current === 'For you' && profile
        ? selectOpportunityMatches(filtered, profile)
        : [],
    [profile, filtered, current],
  );
  const rows =
    current === 'For you'
      ? matches.map((m) => m.item)
      : current === 'Deadlines'
        ? sortOpportunities(
            filtered.filter((r) => r.deadlineType === 'Fixed' && r.deadline),
            'deadline',
          )
        : current === 'Saved'
          ? filtered.filter((r) => saved.opportunityIds.includes(r.id))
          : current === 'Employer mix'
            ? mixEmployers(filtered)
            : filtered;
  const hasFilter = !!(keyword || location || opportunityType);
  const params = filtersToSearchParams(
    { ...emptyOpportunityFilters, keyword, location, opportunityType },
    current === 'For you' ? 'relevance' : 'recent',
  );
  if (current === 'For you') {
    params.set('sort', 'relevance');
    params.set('matches', '1');
  } else if (current === 'Deadlines') params.set('sort', 'deadline');
  else if (current === 'Employer mix') params.set('sort', 'mix');
  else params.delete('sort');
  const tracker = '/opportunities' + (params.size ? '?' + params : '');
  function reset() {
    query('');
    locate('');
    pick('');
    view(tab === 'Latest' ? 'Latest' : 'Employer mix');
  }
  return (
    <div className="station">
      <section className="sky">
        <div className="frame">
          <h1>Discover</h1>
          <p>
            {items && !active.length ? (
              'No opportunities are listed right now. Please check back shortly.'
            ) : (
              <>
                <b>{items ? active.length : '—'}</b> STEM opportunities at{' '}
                <b>{items ? employers : '—'}</b> employers
              </>
            )}
            {items && added>0 && <Link className="intake-link" href="/opportunities?added=7d&sort=mix">{added} added in 7 days ↗</Link>}
          </p>
          <search>
            <form className="omni" action="/opportunities">
              <label>
                <Search size={20} />
                <input
                  name="q"
                  type="search"
                  placeholder="Role, company or skill"
                  aria-label="Search jobs by role, company or skill"
                  value={keyword}
                  onChange={(e) => {
                    query(e.target.value);
                    view(tab === 'Latest' ? 'Latest' : 'Employer mix');
                  }}
                />
              </label>
              <label className="where">
                <MapPin size={18} />
                <span>
                  {location ? locationLabel(location) : 'All locations'}
                </span>
                <ChevronDown size={15} />
                <select
                  disabled={!items}
                  name="location"
                  value={location}
                  onChange={(e) => {
                    locate(e.target.value);
                    view(tab === 'Latest' ? 'Latest' : 'Employer mix');
                  }}
                  aria-label="Country or region"
                >
                  <option value="">All locations</option>
                  {locationGroups.map((g) => (
                    <optgroup key={g.region} label={g.region}>
                      <option value={g.region}>
                        All {g.region}{items ? ' (' + (counts.get(g.region) ?? 0) + ')' : ''}
                      </option>
                      {Object.entries(g.countries).map(([code, name]) => (
                        <option key={code} value={code}>
                          {name}{items ? ' (' + (counts.get(code) ?? 0) + ')' : ''}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              {current === 'Employer mix' && (
                <input type="hidden" name="sort" value="mix" />
              )}
              {opportunityType && (
                <input type="hidden" name="type" value={opportunityType} />
              )}
              <button type="submit">
                Search <ArrowRight size={17} />
              </button>
            </form>
          </search>
          <fieldset className="sky-chips" aria-label="Programme types">
            {types.map(([title, value, Icon]) => (
              <button
                type="button"
                key={value}
                aria-pressed={opportunityType === value}
                onClick={() => {
                  pick(value === opportunityType ? '' : value);
                  view(tab === 'Latest' ? 'Latest' : 'Employer mix');
                }}
              >
                <Icon size={15} />
                {title}
              </button>
            ))}
          </fieldset>
        </div>
      </section>
      <div className="frame dashboard">
        <section className="feed">
          <header className="station-heading">
            <h2>
              Job feed{' '}
              <span aria-live="polite" aria-atomic="true">
                {items ? rows.length : '—'}
              </span>
            </h2>
            {hasFilter ? (
              <button className="plain-link" onClick={reset}>
                Clear filters <X size={15} />
              </button>
            ) : (
              <Link className="plain-link" href={tracker}>
                Open Tracker <ArrowUpRight size={16} />
              </Link>
            )}
          </header>
          <fieldset className="feed-tabs" aria-label="Show opportunities">
            {tabs.map(([name, Icon]) => (
              <button
                key={name}
                title={
                  name === 'Employer mix'
                    ? 'See one role per employer before repeats'
                    : undefined
                }
                aria-pressed={current === name}
                onClick={() => view(name)}
              >
                {Icon && <Icon size={15} aria-hidden />}
                {name === 'Employer mix' ? (
                  <span>
                    <span className="mix-prefix">Employer </span>mix
                  </span>
                ) : (
                  name
                )}
              </button>
            ))}
          </fieldset>
          {!items ? (
            <div className="station-empty" aria-busy={!failed}>
              <CatalogueStatus failed={failed} />
            </div>
          ) : rows.length ? (
            <>
              <RoleFeed
                items={rows.slice(0, 7)}
                now={now}
                closing={current === 'Deadlines'}
                matches={current === 'For you' ? matches : []}
              />
              <Link
                className="feed-more"
                href={current === 'Saved' ? '/my-track' : tracker}
              >
                {current === 'Saved'
                  ? 'Manage saved roles'
                  : current === 'Deadlines'
                    ? 'Sort Tracker by deadline'
                    : current === 'For you'
                      ? 'See all ' + rows.length + ' matches'
                      : rows.length === 1
                        ? 'View in Tracker'
                        : 'See all ' + rows.length + ' opportunities'}{' '}
                <ArrowRight size={17} />
              </Link>
            </>
          ) : (
            <div className="station-empty">
              <h3>
                {current === 'For you'
                  ? profile
                    ? 'No matches for these choices'
                    : 'What do you enjoy working on?'
                  : current === 'Saved'
                    ? 'No saved roles here yet'
                    : current === 'Deadlines'
                      ? 'No confirmed deadlines for these roles'
                      : active.length || hasFilter
                        ? 'No roles found'
                        : 'No roles are listed right now'}
              </h3>
              <p>
                {current === 'For you'
                  ? 'Use your subject, stage and work style to find relevant roles.'
                  : current === 'Saved'
                    ? 'Bookmark a role to start tracking your applications.'
                    : active.length || hasFilter
                      ? 'Try a different location or explore all current opportunities.'
                      : 'The catalogue is empty at the moment. Please check back shortly.'}
              </p>
              {current === 'For you' ? (
                <Link className="btn" href="/personalise">
                  {profile ? 'Edit my profile' : 'Find my path'} <ArrowRight />
                </Link>
              ) : (
                <button className="btn" onClick={reset}>
                  Browse all roles
                </button>
              )}
            </div>
          )}
        </section>
        <aside className="station-rail">
          <DailyGames />
          <Link ref={trail} className="trail" href="/personalise">
            <Compass size={23} />
            <strong>Path Finder</strong>
            <span>
              {profile
                ? 'Explore careers that fit your profile.'
                : 'Match your subject and interests to jobs.'}
            </span>
            <b>
              {profile ? 'My matches' : 'Find my path'} <ArrowRight size={16} />
            </b>
          </Link>
          <Link href="/my-track" className="rail-link">
            <Bookmark size={18} />
            My Track <span>{saved.opportunityIds.length} saved</span>
            <ArrowRight size={16} />
          </Link>
        </aside>
      </div>
    </div>
  );
}
