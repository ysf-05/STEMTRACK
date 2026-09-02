'use client';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowRight, Sparkles } from 'lucide-react';
import { careerCrossovers, careersV2 } from '@/data/careers';
import { stemFields, workStyles } from '@/data/taxonomies';
import type { WorkStyle } from '@/data/types';
import { useStoredPreferences } from '@/hooks/use-preferences';
import { CareerCard } from './CareerCard';
import { useIsMobile } from '@/hooks/use-mobile';

export function CareerExplorer() {
  const searchParams = useSearchParams();
  const stored = useStoredPreferences();
  const queryField = searchParams.get('field');
  const queryWork = searchParams.get('work');
  const validField =
    queryField && stemFields.includes(queryField as (typeof stemFields)[number])
      ? queryField
      : '';
  const validWork =
    queryWork && workStyles.includes(queryWork as WorkStyle)
      ? (queryWork as WorkStyle)
      : null;
  const [fieldChoice, setFieldChoice] = useState<{ set: boolean; value: string }>({ set: false, value: '' });
  const [workChoice, setWorkChoice] = useState<{ set: boolean; value: WorkStyle | null }>({ set: false, value: null });
  const [expanded, setExpanded] = useState(false);
  const isMobile = useIsMobile();
  const field = fieldChoice.set ? fieldChoice.value : queryField !== null ? validField : stored?.fields[0] ?? '';
  const work = workChoice.set ? workChoice.value : queryWork !== null ? validWork : stored?.work[0] ?? null;

  const careers = useMemo(() => {
    if (!field && !work)
      return careersV2.map((career) => ({ career, match: undefined }));
    return careersV2
      .map((career) => ({
        career,
        fieldMatch: Boolean(field && career.stemFields.includes(field)),
        workMatch: Boolean(work && career.workStyles.includes(work)),
      }))
      .filter((match) => match.fieldMatch || match.workMatch)
      .sort(
        (a, b) =>
          Number(b.fieldMatch && b.workMatch) -
            Number(a.fieldMatch && a.workMatch) ||
          Number(b.fieldMatch) - Number(a.fieldMatch) ||
          Number(b.workMatch) - Number(a.workMatch) ||
          a.career.title.localeCompare(b.career.title),
      )
      .map(({ career, fieldMatch, workMatch }) => ({
        career,
        match: {
          kind: fieldMatch ? ('direct' as const) : ('adjacent' as const),
          reason:
            fieldMatch && workMatch
              ? `${field} is a mapped background, with work that includes ${work}.`
              : fieldMatch
                ? `${field} is a mapped background for this direction.`
                : `Matches your interest in ${work}; review the routes into this career.`,
        },
      }));
  }, [field, work]);

  const crossovers = useMemo(() => {
    const contextual = field
      ? careerCrossovers.filter((path) => path.from === field)
      : careerCrossovers.filter(
          (path, index, all) =>
            all.findIndex((candidate) => candidate.from === path.from) === index,
        );
    return contextual.slice(0, field ? 3 : 4);
  }, [field]);

  const updateUrl = (nextField: string, nextWork: WorkStyle | null) => {
    const params = new URLSearchParams();
    if (nextField) params.set('field', nextField);
    if (nextWork) params.set('work', nextWork);
    window.history.replaceState(
      {},
      '',
      params.toString() ? `/careers?${params}` : '/careers',
    );
  };
  const chooseField = (value: string) => {
    const next = value === field ? '' : value;
    setFieldChoice({ set: true, value: next });
    setExpanded(false);
    updateUrl(next, work);
  };
  const chooseWork = (value: WorkStyle) => {
    const next = value === work ? null : value;
    setWorkChoice({ set: true, value: next });
    setExpanded(false);
    updateUrl(field, next);
  };
  const reset = () => {
    setFieldChoice({ set: true, value: '' });
    setWorkChoice({ set: true, value: null });
    setExpanded(false);
    window.history.replaceState({}, '', '/careers');
  };
  const personalised =
    !fieldChoice.set &&
    !workChoice.set &&
    Boolean(stored) &&
    ((queryField === null && Boolean(field)) ||
      (queryWork === null && Boolean(work)));
  const summary =
    [field, work].filter(Boolean).join(' + ') ||
    'All STEM backgrounds and work styles';
  const visibleLimit = isMobile ? 6 : 8;
  const visibleCareers = expanded ? careers : careers.slice(0, visibleLimit);

  return (
    <>
      <section className="pagehero careers-hero">
        <p className="eyebrow">STEMTRACK CAREER EXPLORER</p>
        <h1>Explore where STEM can take you.</h1>
        <p>
          Start with what you study, then add how you like to work. See strong
          matches first, with a few worthwhile routes you may not have considered.
        </p>
      </section>
      <section className="career-explorer" aria-label="Career explorer">
        <div className="career-explorer__controls">
          <div className="explorer-control" data-control="field">
            <p className="eyebrow">01 · YOUR STEM BACKGROUND</p>
            <h2>Start with what you study.</h2>
            <p>
              Choose one field as a launch point. Clear it at any time to return
              to a neutral view.
            </p>
            {personalised && (
              <span className="personalised-note">
                <Sparkles /> Personalised from My Track
              </span>
            )}
            <div className="field-chips">
              {stemFields.map((value) => (
                <button
                  key={value}
                  className={field === value ? 'selected' : ''}
                  aria-pressed={field === value}
                  onClick={() => chooseField(value)}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>
          <div className="explorer-control" data-control="work">
            <p className="eyebrow">02 · HOW YOU LIKE TO WORK</p>
            <h2>What kind of work sounds energising?</h2>
            <div className="workstyle-compact">
              {workStyles.map((style) => (
                <button
                  key={style}
                  className={work === style ? 'selected' : ''}
                  aria-pressed={work === style}
                  onClick={() => chooseWork(style)}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="career-explorer__results" aria-live="polite">
          <div className="career-result-summary">
            <div>
              <p className="eyebrow">LIVE CAREER MATCHES</p>
              <h2>{summary}</h2>
              <p>{careers.length} career directions</p>
            </div>
            {(field || work) && (
              <button className="text-button" onClick={reset}>
                Clear exploration
              </button>
            )}
          </div>
          <div className="career-grid">
            {visibleCareers.map(({ career, match }) => (
              <CareerCard key={career.id} career={career} match={match} preferredField={field || undefined} />
            ))}
          </div>
          {careers.length > visibleLimit && (
            <div className="career-disclosure">
              <button className="btn btn--secondary" type="button" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded}>
                {expanded ? 'Show fewer directions' : 'Show more career directions'}
              </button>
            </div>
          )}
        </div>
      </section>
      <section className="experience-section crossover-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">UNEXPECTED DIRECTIONS</p>
            <h2>
              {field
                ? `Unexpected directions from ${field}`
                : 'Your degree can travel further than you think.'}
            </h2>
            <p>
              These crossover paths connect familiar STEM capabilities to work
              students may not meet in the classroom.
            </p>
          </div>
        </div>
        <div className="crossover-grid">
          {crossovers.map((path) => (
            <Link
              key={`${path.from}-${path.to}`}
              href={`/careers/${path.careerSlug}`}
            >
              <span>{path.from}</span>
              <ArrowRight />
              <b>{path.to}</b>
              <p>{path.reason}</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
