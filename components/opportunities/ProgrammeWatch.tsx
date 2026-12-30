'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRight, Bookmark, Search } from 'lucide-react';
import programmes from '@/data/programme-watch.json';
import { locationGroups, locationLabel } from '@/lib/geography';
import type {
  ProgrammeCheck,
  ProgrammeChecks,
} from '@/lib/opportunities/programme-monitor';

const saveKey = 'stemtrack:watched-programmes:v1';
const format = (value: string | number) =>
  new Date(value).toLocaleDateString('en-GB', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

function status(check: ProgrammeCheck | undefined) {
  switch (check?.state) {
    case 'closed':
      return 'Last intake closed';
    case 'dates':
      return check.deadline
        ? 'Deadline · ' + format(check.deadline)
        : 'Check dates';
    case 'upcoming':
      return check.opens ? 'Opens · ' + format(check.opens) : 'Upcoming';
    case 'announced':
      return 'Intake announced';
    default:
      return 'Check dates';
  }
}

export default function ProgrammeWatch() {
  const [checks, setChecks] = useState<ProgrammeChecks>({});
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState('');
  const [saved, setSaved] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const stored = JSON.parse(localStorage.getItem(saveKey) ?? '[]');
      if (Array.isArray(stored))
        return programmes.filter((p) => stored.includes(p.id)).map((p) => p.id);
    } catch { /* Private browsing can disable storage. Save in memory. */ }
    return [];
  });
  const [onlySaved, setOnlySaved] = useState(false);
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/programme-watch', { signal: controller.signal })
      .then(async (r) => (r.ok ? r.json() : {}))
      .then((value) => {
        if (value && typeof value === 'object')
          setChecks(value as ProgrammeChecks);
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoaded(true);
      });
    return () => controller.abort();
  }, []);
  function toggle(id: string) {
    const next = saved.includes(id)
      ? saved.filter((key) => key !== id)
      : [...saved, id];
    setSaved(next);
    try {
      localStorage.setItem(saveKey, JSON.stringify(next));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }
  const watched = programmes.filter((p) => !onlySaved || saved.includes(p.id));
  const results = watched
    .filter(
      (p) =>
        (!country || p.country === country) &&
        [
          p.host,
          p.title,
          p.note,
          p.subject,
          locationLabel(p.country),
          ...(p.sites ?? []).map((s) => s.name),
        ]
          .join(' ')
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => {
      const rank = (p: typeof a) => {
        const c = checks[p.id];
        return (
          c?.deadline ??
          c?.opens ??
          (c?.state === 'announced' ? 'a' : c?.state === 'closed' ? 'z' : 'b')
        );
      };
      return rank(a).localeCompare(rank(b)) || a.host.localeCompare(b.host);
    });
  return (
    <div className="programme-watch">
      <p>
        Follow recurring programmes between intakes. These pages are separate
        from job listings. Check eligibility and application times with the
        host.
      </p>
      <div className="programme-tools">
        <label>
          <Search size={17} aria-hidden />
          <input
            type="search"
            aria-label="Search programmes"
            placeholder="Subject, programme or host"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          aria-label="Programme country"
          value={country}
          onChange={(e) => setCountry(e.target.value)}
        >
          <option value="">All countries</option>
          {locationGroups.map((g) => (
            <optgroup key={g.region} label={g.region}>
              {Object.entries(g.countries).map(([code, name]) => (
                <option key={code} value={code}>
                  {name} ({watched.filter((p) => p.country === code).length})
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <button
          aria-pressed={onlySaved}
          onClick={() => setOnlySaved((v) => !v)}
        >
          Saved ({saved.length})
        </button>
      </div>
      <output className="programme-count">
        {results.length} {results.length === 1 ? 'programme' : 'programmes'} ·{' '}
        {storageError
          ? 'Saves only last for this visit'
          : 'Saves stay on this device'}
      </output>
      {results.length === 0 && (
        <button
          className="btn"
          onClick={() => {
            setCountry('');
            setQuery('');
            setOnlySaved(false);
          }}
        >
          Show all programmes
        </button>
      )}
      {results.map((p) => {
        const c = checks[p.id];
        const reviewed =
          (!c || c.state === 'unavailable') &&
          p.publishedDeadline &&
          p.publishedDeadline >= new Date().toISOString().slice(0, 10)
            ? p.publishedDeadline
            : null;
        const marked = saved.includes(p.id);
        return (
          <article className="programme" key={p.id}>
            <div className="programme-host">
              {p.host}
              <small>{locationLabel(p.country)}</small>
            </div>
            <div className="programme-main">
              <a href={p.url} target="_blank" rel="noopener noreferrer">
                {p.title} <ArrowUpRight size={15} aria-hidden />
              </a>
              <small>{p.note}</small>
              {p.sites && (
                <details>
                  <summary>{p.sites.length} host universities</summary>
                  {p.sites.map((s) => (
                    <a
                      key={s.href}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {s.name} ↗
                    </a>
                  ))}
                </details>
              )}
            </div>
            <div className="programme-date" data-state={c?.state}>
              {reviewed ? 'Listed date · ' + format(reviewed) : status(c)}
              <small>
                {!loaded
                  ? 'Checking dates…'
                  : c && c.state !== 'unavailable'
                    ? 'Page checked ' + format(c.at)
                    : 'Check with host'}
              </small>
            </div>
            <button
              type="button"
              aria-label={`${marked ? "Remove" : "Save"} ${p.host} ${p.title}`}
              aria-pressed={marked}
              onClick={() => toggle(p.id)}
            >
              <Bookmark
                aria-hidden
                size={18}
                fill={marked ? 'currentColor' : 'none'}
              />
            </button>
          </article>
        );
      })}
    </div>
  );
}
