'use client';
import { RouteMarker } from '@/components/layout/RouteMarker';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ArrowLeft,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { AppLink } from '@/components/shared/AppLink';
import { CatalogueStatus, useCatalogue } from '@/components/opportunities/OpportunityDataProvider';
import { useStoredPreferences } from '@/hooks/use-preferences';
import { RoleFeed } from '@/components/home/HomeOpportunities';
import { PersonalisationResults } from './PersonalisationResults';
import {
  clearPreferences,
  emptyPreferences,
  loadPreferences,
  sanitisePreferences,
  savePreferences,
} from '@/lib/preferences';
import { locationGroups, locationLabel } from '@/lib/geography';
import { isCurrentPublicOpportunity } from '@/lib/opportunities/discovery';
import {
  rankMatches,
  scoreCareer,
  selectOpportunityMatches,
} from '@/lib/recommendations';
import { universityStages } from '@/lib/opportunities/university';
import {
  industryNames,
  opportunityPrioritiesFor,
  stemFields,
  undergraduateYears,
  workStyles,
} from '@/data/taxonomies';
import { careersV2 } from '@/data/careers';
import type { Preferences } from '@/data/types';

export function PersonalisationFlow({
  trackMode = false,
  onStep,
}: {
  trackMode?: boolean;
  onStep?: (step: number) => void;
}) {
  const stored = useStoredPreferences();
  if (trackMode) return <PersonalisationResults preferences={stored} />;
  return <Finder initial={stored} onStep={onStep} />;
}
const stops = [
  'Study stage',
  'Subject',
  'Work style',
  'Preferences',
  'Matches',
];
const route = [
  'M249 785 C225 746 370 728 375 674 C380 631 170 618 188 567',
  'M188 567 C201 518 450 516 463 472',
  'M463 472 C488 425 165 410 178 374 C183 346 311 333 355 327',
  'M355 327 C442 316 408 294 330 283 C218 267 120 263 163 240 C183 226 317 206 303 192 C298 186 249 185 263 178 C283 168 355 164 343 154 C336 146 270 137 291 132 L333 118',
];
const points = [
  [249, 785],
  [188, 567],
  [463, 472],
  [355, 327],
  [333, 118],
];
// Unsaved choices survive opening a result and coming back in the same tab.
const progressKey = 'stemtrack:path-finder:v1';
function readProgress() {
  try {
    const value: unknown = JSON.parse(
      sessionStorage.getItem(progressKey) ?? 'null',
    );
    if (!value || typeof value !== 'object') return null;
    const { step, draft } = value as { step?: unknown; draft?: unknown };
    return {
      step:
        typeof step === 'number' && Number.isInteger(step) && step >= 0 && step <= 4
          ? step
          : 0,
      draft: draft == null ? null : sanitisePreferences(draft),
    };
  } catch {
    return null;
  }
}
function writeProgress(step: number, draft: Preferences | null) {
  try {
    if (!step && !draft) sessionStorage.removeItem(progressKey);
    else sessionStorage.setItem(progressKey, JSON.stringify({ step, draft }));
  } catch {
    /* Progress then lasts only while this page stays open. */
  }
}

function Finder({
  initial,
  onStep,
}: {
  initial: Preferences | null;
  onStep?: (step: number) => void;
}) {
  const [step, setStep] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  function go(index: number) {
    setStep(index);
    onStep?.(index);
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  }
  const [draft, update] = useState<Preferences | null>(null);
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current) return;
    // After hydration, so the server and first client render agree.
    const frame = requestAnimationFrame(() => {
      restored.current = true;
      const progress = readProgress();
      if (!progress) return;
      const choices = progress.draft ?? loadPreferences() ?? emptyPreferences;
      // Never reopen a step the restored choices could not have reached.
      const reachable = !choices.stage.length
        ? 0
        : !choices.fields.length
          ? 1
          : 4;
      const resumed = Math.min(progress.step, reachable);
      if (progress.draft) update(progress.draft);
      if (resumed) {
        setStep(resumed);
        onStep?.(resumed);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [onStep]);
  useEffect(() => {
    if (restored.current) writeProgress(step, draft);
  }, [step, draft]);
  const [cleared, keep] = useState<Preferences | null>(null);
  const [pathLimit, setPathLimit] = useState(3);
  const [notice, notify] = useState('');
  const [stored, setStored] = useState(false);
  const prefs = draft ?? initial ?? emptyPreferences;
  const [now] = useState(() => new Date());
  const { items, failed, load } = useCatalogue(step === 4);
  const active = useMemo(
    () => (items ?? []).filter((r) => isCurrentPublicOpportunity(r, now)),
    [items, now],
  );
  const stage = prefs.stage[0];
  const ready = !!stage && prefs.fields.length > 0;
  const matches = useMemo(
    () => (ready ? selectOpportunityMatches(active, prefs) : []),
    [active, prefs, ready],
  );
  const careers = useMemo(
    () =>
      rankMatches(careersV2, scoreCareer, prefs).filter(
        (m) =>
          m.score > 0 &&
          m.item.stemFields.some((f) => prefs.fields.includes(f)),
      ),
    [prefs],
  );
  const types = opportunityPrioritiesFor(stage, prefs.undergraduateYears[0]);
  function change(key: keyof Preferences, value: string, single = false) {
    const current = prefs[key] as string[];
    const next = {
      ...prefs,
      [key]: current.includes(value)
        ? current.filter((x) => x !== value)
        : single
          ? [value]
          : [...current, value],
    } as Preferences;
    if (key === 'stage') next.undergraduateYears = [];
    if (key === 'stage' || key === 'undergraduateYears')
      next.opportunityTypes = next.opportunityTypes.filter((v) =>
        opportunityPrioritiesFor(
          next.stage[0],
          next.undergraduateYears[0],
        ).includes(v),
      );
    if (key === 'locations')
      for (const group of locationGroups) {
        if (value === group.region)
          next.locations = next.locations.filter(
            (v) => !Object.hasOwn(group.countries, v),
          );
        if (Object.hasOwn(group.countries, value))
          next.locations = next.locations.filter((v) => v !== group.region);
      }
    setPathLimit(3);
    update(next);
    notify('');
    setStored(false);
  }
  function choices(
    key: keyof Preferences,
    values: readonly string[],
    single = false,
  ) {
    return (
      <div className="pick-list">
        {values.map((v) => {
          const chosen = (prefs[key] as string[]).includes(v);
          return (
            <button
              type="button"
              key={v}
              aria-pressed={chosen}
              onClick={() => change(key, v, single)}
            >
              {chosen && <Check size={14} />}
              {locationGroups.some((g) => g.region === v)
                ? 'All ' + v
                : locationLabel(v)}
            </button>
          );
        })}
      </div>
    );
  }
  function save() {
    try {
      savePreferences(prefs);
      setStored(true);
      notify('Profile saved on this device.');
    } catch {
      notify('Storage is unavailable. You can still explore matches here.');
    }
  }
  return (
    <div className="ascent" data-step={step}>
      <div className="ascent-view">
        <div
          className="progress-ascent"
          style={
            {
              '--focus-y': (points[step][1] / 840) * 100 + '%',
              '--view-y': [92, 67, 55, 41, 17][step] + '%',
              '--mobile-y': [73, 54, 46, 42, 25][step] + '%',
            } as React.CSSProperties
          }
        >
          <svg viewBox="0 0 560 840" aria-hidden="true">
            <RouteMarker segments={route} step={step} />
          </svg>
          {points.map(([x, y], i) => (
            <button
              type="button"
              key={i}
              className="waypoint"
              aria-hidden="true"
              title={stops[i]}
              aria-current={step === i ? 'step' : undefined}
              disabled={(i > 0 && !stage) || (i > 1 && !ready)}
              tabIndex={-1}
              onClick={() => go(i)}
              style={{
                left: (x / 560) * 100 + '%',
                top: (y / 840) * 100 + '%',
              }}
            />
          ))}
        </div>
      </div>
      <div className="frame finder" tabIndex={-1} ref={panel}>
        <div className="path-heading">
          <h1>Path Finder</h1>
          <p>Match your degree and interests to careers and open roles.</p>
        </div>
        <nav aria-label="Path Finder steps" className="path-steps">
          {stops.map((label, i) => (
            <button
              key={label}
              aria-label={label}
              aria-current={i === step ? 'step' : undefined}
              disabled={(i > 0 && !stage) || (i > 1 && !ready)}
              onClick={() => go(i)}
            >
              <i data-past={i < step} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="path-body" key={step}>
          <section
            className="choices"
            aria-label="Your preferences"
            hidden={step === 4}
          >
            <fieldset hidden={step !== 0}>
              <legend>Study stage</legend>
              {choices('stage', universityStages, true)}
              {stage === 'Undergraduate' && (
                <>
                  <h3>Year of study</h3>
                  {choices('undergraduateYears', undergraduateYears, true)}
                </>
              )}
            </fieldset>
            <fieldset hidden={step !== 1}>
              <legend>What do you study?</legend>
              {choices('fields', stemFields)}
            </fieldset>
            <fieldset hidden={step !== 2}>
              <legend>How do you like to work?</legend>
              {choices('work', workStyles)}
            </fieldset>
            <div hidden={step !== 3}>
              <details open>
                <summary>
                  Locations{' '}
                  {prefs.locations.length
                    ? '(' + prefs.locations.length + ')'
                    : ''}
                </summary>
                {locationGroups.map((g) => (
                  <fieldset key={g.region}>
                    <legend>{g.region}</legend>
                    {choices('locations', [
                      g.region,
                      ...Object.keys(g.countries),
                    ])}
                  </fieldset>
                ))}
              </details>
              <details>
                <summary>Industries and programme types</summary>
                <fieldset>
                  <legend>Industries</legend>
                  {choices('industries', industryNames)}
                </fieldset>
                {stage && (
                  <fieldset>
                    <legend>Prioritise these programmes</legend>
                    {choices('opportunityTypes', types)}
                  </fieldset>
                )}
              </details>
            </div>
            <div className="finder-actions">
              {step > 0 && (
                <button className="text-button" onClick={() => go(step - 1)}>
                  <ArrowLeft size={16} /> Back
                </button>
              )}
              <button
                className="btn"
                disabled={step === 0 ? !stage : !ready}
                aria-describedby="path-finder-hint"
                onClick={() => go(step + 1)}
              >
                {step === 3 ? 'Show matches' : 'Continue'} <ArrowRight />
              </button>
            </div>
            <output id="path-finder-hint">
              {step < 2
                ? step === 0
                  ? 'Choose your current study stage.'
                  : 'Choose at least one subject.'
                : 'Optional. Leave blank to keep your options open.'}
            </output>
          </section>
          {step === 4 && ready && (
            <section className="finder-output" id="matches">
              <header className="station-heading">
                <h2>
                  <Sparkles size={22} />
                  Your matches
                </h2>
                {stored && (
                  <AppLink className="plain-link" href="/my-track">
                    My Track <ArrowRight size={15} />
                  </AppLink>
                )}
              </header>
              <p className="finder-count" aria-live="polite">
                {items && matches.length + ' opportunities · '}
                {careers.length} career paths
              </p>
              <div className="finder-actions">
                <button className="btn" disabled={!ready} onClick={save}>
                  {stored ? (
                    <>
                      <Check />
                      Saved
                    </>
                  ) : (
                    <>
                      Save profile <ArrowRight />
                    </>
                  )}
                </button>
                <button className="plain-link" onClick={() => go(0)}>
                  Edit choices
                </button>
              </div>
              <output>
                {notice ||
                  (items && !matches.length
                    ? 'No open roles fit yet. Widen your locations or programme types, or save to be matched as new roles arrive.'
                    : 'Save on this device to see these matches in Tracker.')}
              </output>
              <h3>Careers to explore</h3>
              <div className="finder-paths">
                {careers.slice(0, pathLimit).map(({ item, reasons }) => (
                  <AppLink key={item.id} href={'/careers/' + item.slug}>
                    <strong>
                      {item.title}
                      <ArrowUpRight size={17} />
                    </strong>
                    <p>{item.summary}</p>
                    <small>{reasons.slice(0, 3).join(' · ')}</small>
                  </AppLink>
                ))}
                {!careers.length && (
                  <p>Try another subject or explore industries.</p>
                )}
              </div>
              {careers.length > 3 && (
                <button
                  className="plain-link path-more"
                  onClick={() =>
                    setPathLimit((n) => (n >= careers.length ? 3 : n + 3))
                  }
                >
                  {pathLimit >= careers.length
                    ? 'Show fewer paths'
                    : 'Show more career paths'}{' '}
                  <ArrowRight size={16} />
                </button>
              )}
              <h3>Matching opportunities</h3>
              {!items ? (
                <CatalogueStatus failed={failed} onRetry={() => load(true)} />
              ) : matches.length ? (
                <>
                  <p>
                    Open a role to check eligibility and see why it came up.
                  </p>
                  <RoleFeed
                    items={matches.slice(0, 5).map((m) => m.item)}
                    matches={matches}
                    now={now}
                  />
                  {matches.length > 5 &&
                    (stored || (!draft && initial) ? (
                      <AppLink
                        className="plain-link"
                        href="/opportunities?sort=relevance&matches=1"
                      >
                        See all matches <ArrowRight size={16} />
                      </AppLink>
                    ) : (
                      <button className="plain-link" onClick={save}>
                        Save profile to see all {matches.length} matches{' '}
                        <ArrowRight size={16} />
                      </button>
                    ))}
                </>
              ) : (
                <p className="finder-none">
                  No current openings fit these choices. Try another location or{' '}
                  <AppLink className="plain-link" href="/opportunities">
                    explore all roles
                  </AppLink>
                  .
                </p>
              )}
              <div className="profile-maintenance">
                {' '}
                <button
                  className="text-button"
                  onClick={() => {
                    keep(prefs);
                    go(0);
                    update(emptyPreferences);
                    setStored(false);
                    notify(
                      initial
                        ? 'Choices cleared. Your saved profile is unchanged.'
                        : 'Choices cleared.',
                    );
                  }}
                >
                  <RotateCcw size={15} />
                  Clear choices
                </button>
                {initial && (
                  <button
                    className="plain-link"
                    onClick={() => {
                      if (
                        !window.confirm(
                          'Remove your saved profile? Your bookmarks and applications will stay.',
                        )
                      )
                        return;
                      try {
                        clearPreferences();
                        go(0);
                        update(emptyPreferences);
                        setStored(false);
                        notify('Saved profile removed.');
                      } catch {
                        notify('Storage is unavailable.');
                      }
                    }}
                  >
                    Remove saved profile
                  </button>
                )}
              </div>{' '}
            </section>
          )}
          {step > 0 && step < 4 && ready && (
            <button className="plain-link quick-match" onClick={() => go(4)}>
              {items ? `See ${matches.length} matching roles` : 'View matches'} <ArrowRight size={16} />
            </button>
          )}
        </div>
        {step === 0 && initial && (
          <div className="path-return">
            <button
              className="plain-link"
              disabled={!ready}
              onClick={() => go(4)}
            >
              View matches <ArrowRight size={16} />
            </button>
          </div>
        )}
        {step !== 4 && notice && (
          <output className="finder-notice">
            {notice}
            {notice.startsWith('Choices cleared') && cleared && (
              <button
                type="button"
                className="plain-link"
                onClick={() => {
                  update(cleared);
                  keep(null);
                  notify('');
                  go(4);
                }}
              >
                Undo
              </button>
            )}
          </output>
        )}
      </div>
    </div>
  );
}
