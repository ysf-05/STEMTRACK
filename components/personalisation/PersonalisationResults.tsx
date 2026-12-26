'use client';
import { useState, useEffect } from 'react';
import {
  ArrowRight,
  Bookmark,
  CalendarPlus,
  ChevronRight,
  NotebookPen,
  Compass,
} from 'lucide-react';
import { AppLink } from '@/components/shared/AppLink';
import { useSavedItems } from '@/hooks/use-saved-items';
import { CatalogueStatus, useCatalogue } from '@/components/opportunities/OpportunityDataProvider';
import { SavedSearches } from '@/components/opportunities/SavedSearches';
import { OpportunityRow } from '@/components/opportunities/OpportunityRow';
import { SaveButton } from '@/components/saved/SaveButton';
import { RoleFeed } from '@/components/home/HomeOpportunities';
import { ApplicationStage, stages } from './ApplicationStage';
import { Leaderboard } from '@/components/games/Leaderboard';
import { careersV2 } from '@/data/careers';
import { companies } from '@/data/companies';
import { insightsV2 } from '@/data/insights';
import type { Preferences, Opportunity } from '@/data/types';
import { resolveSavedOpportunities } from '@/lib/saved';
import { isCurrentPublicOpportunity } from '@/lib/opportunities/discovery';
import { selectOpportunityMatches } from '@/lib/recommendations';
import { profileValues } from '@/lib/preferences';

import { CompareRoles } from './CompareRoles';
function noteKey(id: string) {
  return 'stemtrack:notes:v1:' + id;
}
function Note({ id, title }: { id: string; title: string }) {
  const [value, setValue] = useState(() => {
      try {
        return localStorage.getItem(noteKey(id)) ?? '';
      } catch {
        return '';
      }
    }),
    [message, report] = useState('');
  return (
    <details className="role-note">
      <summary>
        <NotebookPen size={15} />
        {value ? 'Edit notes' : 'Add notes'}
      </summary>
      <textarea
        aria-label={'Notes for ' + title}
        placeholder="Next step, interview date or a question to ask…"
        value={value}
        onChange={(e) => {
          const text = e.target.value;
          setValue(text);
          try {
            if (text) localStorage.setItem(noteKey(id), text);
            else localStorage.removeItem(noteKey(id));
            report(text ? 'Saved on this device' : 'Notes removed');
          } catch {
            report('Notes could not be saved.');
          }
        }}
      />
      <output>
        {message || 'Private to this browser. Clear the text to delete it.'}
      </output>
    </details>
  );
}
function deadlineFile(item: Opportunity) {
  const escape = (v: string) =>
    v
      .replaceAll('\\', '\\\\')
      .replace(/\r?\n|\r/g, '\\n')
      .replace(/[,;]/g, (c) => '\\' + c);
  const date = item.deadline?.replaceAll('-', '');
  const data = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//STEMTRACK//Deadline//EN',
    'BEGIN:VEVENT',
    'UID:' + escape(item.id) + '@stemtrack.org',
    'DTSTAMP:' +
      new Date()
        .toISOString()
        .replace(/[-:]/g, '')
        .replace(/\.\d+Z$/, 'Z'),
    'DTSTART;VALUE=DATE:' + date,
    'SUMMARY:' + escape('Deadline · ' + item.companyName + ' · ' + item.title),
    'URL:https://stemtrack.org/opportunities/' + encodeURIComponent(item.slug),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(data);
}
export function PersonalisationResults({
  preferences,
}: {
  preferences: Preferences | null;
}) {
  const saved = useSavedItems();
  const { items, failed, load } = useCatalogue(true);
  const catalogue = items ?? [];
  const [now] = useState(() => new Date());
  const [filter, choose] = useState('All');
  const [stageMap, update] = useState<Record<string, string>>({});
  const [all, expand] = useState(false);
  const roles = resolveSavedOpportunities(saved, catalogue);
  useEffect(() => {
    const sync = () => {
      const current: Record<string, string> = {};
      for (const id of saved.opportunityIds) {
        try {
          const v = localStorage.getItem('stemtrack-application-stage:' + id);
          if (v && stages.some((s) => s === v)) current[id] = v;
        } catch {
          break;
        }
      }
      update(current);
    };
    sync();
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [saved]);
  const byStage = (s: string) =>
    roles.filter((r) => s === 'All' || (stageMap[r.id] ?? 'Interested') === s);
  const matched = preferences
    ? selectOpportunityMatches(
        catalogue.filter(
          (x) =>
            isCurrentPublicOpportunity(x, now) &&
            !saved.opportunityIds.includes(x.id),
        ),
        preferences,
        3,
      )
    : [];
  const extras = [
    ...careersV2
      .filter((x) => saved.careerIds.includes(x.id))
      .map((x) => ({
        type: 'career' as const,
        id: x.id,
        title: x.title,
        path: '/careers/' + x.slug,
      })),
    ...companies
      .filter((x) => saved.companyIds.includes(x.id))
      .map((x) => ({
        type: 'company' as const,
        id: x.id,
        title: x.name,
        path: '/companies/' + x.slug,
      })),
    ...insightsV2
      .filter((x) => saved.insightIds.includes(x.id))
      .map((x) => ({
        type: 'insight' as const,
        id: x.id,
        title: x.title,
        path: '/insights/' + x.slug,
      })),
  ];
  return (
    <>
      <section className="workspace-hero">
        <h1>My Track</h1>
        <p>Manage your applications and saved opportunities on this device.</p>
        <AppLink href="/personalise">
          <Compass size={17} />
          {preferences ? 'Edit profile' : 'Find my path'}{' '}
          <ArrowRight size={15} />
        </AppLink>
      </section>
      <div className="frame workspace">
        <section className="applications saved-opportunities-module">
          <header className="station-heading">
            <h2>Applications</h2>
            <AppLink className="plain-link" href="/opportunities">
              Open Tracker <ArrowRight size={15} />
            </AppLink>
          </header>
          {items && <CompareRoles roles={roles} preferences={preferences} now={now} />}
          {items && (
          <fieldset
            className="stage-switch"
            aria-label="Filter by application stage"
          >
            {['All', ...stages].map((s) => (
              <button
                key={s}
                aria-pressed={filter === s}
                onClick={() => choose(s)}
              >
                {s}
                <b>{byStage(s).length}</b>
              </button>
            ))}
          </fieldset>
          )}
          {!items ? (
            <div className="station-empty" aria-busy={!failed}>
              {saved.opportunityIds.length > 0 && (
                <p>{saved.opportunityIds.length} saved on this device.</p>
              )}
              <CatalogueStatus failed={failed} onRetry={() => load(true)} />
            </div>
          ) : !roles.length ? (
            <div className="station-empty">
              <Bookmark />
              <h3>Build your shortlist</h3>
              <p>
                Save a role to track its stage, add a private note and keep its
                deadline in view.
              </p>
              <AppLink className="btn" href="/opportunities">
                Find a role <ArrowRight size={16} />
              </AppLink>
            </div>
          ) : !byStage(filter).length ? (
            <div className="station-empty">
              <h3>No applications in this stage</h3>
              <button className="plain-link" onClick={() => choose('All')}>
                Show all applications
              </button>
            </div>
          ) : (
            byStage(filter).map((item) => (
              <div className="application-entry" key={item.id}>
                <OpportunityRow opportunity={item} now={now} showDeadline>
                  <ApplicationStage
                    id={item.id}
                    title={item.title}
                    onStage={(value) =>
                      update((old) => ({ ...old, [item.id]: value }))
                    }
                  />
                </OpportunityRow>
                <div className="application-extras">
                  <Note id={item.id} title={item.title} />
                  {item.deadlineType === 'Fixed' &&
                    item.deadline &&
                    isCurrentPublicOpportunity(item, now) && (
                      <a
                        download={item.slug + '.ics'}
                        href={deadlineFile(item)}
                      >
                        <CalendarPlus size={15} />
                        Add deadline to calendar
                      </a>
                    )}
                </div>
              </div>
            ))
          )}
        </section>
        <SavedSearches />
        {preferences && (
          <section className="profile-strip">
            <h2>My profile</h2>
            <p>{profileValues(preferences).join(' · ')}</p>
            <AppLink className="plain-link" href="/personalise">
              Explore my career paths <ChevronRight size={16} />
            </AppLink>
          </section>
        )}
        {extras.length > 0 && (
          <section>
            <h2>Saved for later</h2>
            <div className="saved-preview-grid">
              {extras.slice(0, all ? extras.length : 3).map((item) => (
                <div key={item.path}>
                  <AppLink href={item.path}>
                    {item.title} <ChevronRight size={16} />
                  </AppLink>
                  <SaveButton
                    type={item.type}
                    title={item.title}
                    id={item.id}
                  />
                </div>
              ))}
            </div>
            {extras.length > 3 && (
              <button className="plain-link" onClick={() => expand(!all)}>
                {all ? 'Show fewer' : 'View all saved'}
              </button>
            )}
          </section>
        )}
        {!!matched.length && (
          <section>
            <header className="station-heading">
              <h2>More matches</h2>
              <AppLink
                className="plain-link"
                href="/opportunities?sort=relevance&matches=1"
              >
                View more <ArrowRight size={16} />
              </AppLink>
            </header>
            <RoleFeed
              items={matched.map((m) => m.item)}
              matches={matched}
              now={now}
            />
          </section>
        )}
        <Leaderboard/>
      </div>
    </>
  );
}
