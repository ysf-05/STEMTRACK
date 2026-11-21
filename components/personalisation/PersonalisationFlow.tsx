'use client';
import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Preferences } from '@/data/types';
import {
  industryNames,
  opportunityPrioritiesFor,
  stemFields,
  undergraduateYears,
  workStyles,
} from '@/data/taxonomies';
import { emptyPreferences, savePreferences } from '@/lib/preferences';
import { useStoredPreferences } from '@/hooks/use-preferences';
import { PersonalisationResults } from './PersonalisationResults';

import { locationGroups, locationLabel } from '@/lib/geography';
import { universityStages } from '@/lib/opportunities/university';

type PreferenceKey = keyof Preferences;
interface Step {
  key: PreferenceKey;
  question: string;
  description: string;
  options: readonly string[];
  single?: boolean;
}

export function PersonalisationFlow({ trackMode = false }: { trackMode?: boolean }) {
  const stored = useStoredPreferences();
  const [sessionSaved, setSessionSaved] = useState<Preferences | null>(null);
  const saved = sessionSaved ?? stored;
  const [editing, setEditing] = useState(false);
  const [preferences, setPreferences] = useState<Preferences>(emptyPreferences);
  const [index, setIndex] = useState(0);
  const stage = preferences.stage[0];
  const undergraduateYear = preferences.undergraduateYears[0];

  const steps = useMemo<Step[]>(() => {
    const list: Step[] = [
      {
        key: 'stage',
        question: 'What stage are you at?',
        description: 'Choose the stage that best describes you now.',
        options: universityStages,
        single: true,
      },
    ];
    if (stage === 'Undergraduate')
      list.push({
        key: 'undergraduateYears',
        question: 'Where are you in your undergraduate degree?',
        description: 'Choose the point that best reflects where you are now.',
        options: undergraduateYears,
        single: true,
      });
    return [
      ...list,
      {
        key: 'fields',
        question: 'What do you study?',
        description: 'Choose one or more subjects that shape your current strengths.',
        options: stemFields,
      },
      {
        key: 'work',
        question: 'How do you like to work?',
        description: 'Choose the kinds of activity you would like more of in your work.',
        options: workStyles,
      },
      {
        key: 'industries',
        question: 'Which industries interest you?',
        description: 'Choose any landscapes you want to see more often.',
        options: industryNames,
      },
      {
        key: 'locations',
        question: 'Where would you like to work?',
        description: 'Choose countries or include every supported country in a region.',
        options: locationGroups.flatMap(group => [group.region, ...Object.keys(group.countries)]),
      },
      {
        key: 'opportunityTypes',
        question: 'Which opportunities should STEMTRACK prioritise for you?',
        description: 'Choose the programmes that would be most useful at your stage.',
        options: opportunityPrioritiesFor(stage, undergraduateYear),
      },
    ];
  }, [stage, undergraduateYear]);

  const renewStage = Boolean(saved && saved.stage.length === 0 && !trackMode);
  if ((saved || trackMode) && !editing && !renewStage)
    return (
      <PersonalisationResults
        preferences={saved ?? emptyPreferences}
        hasProfile={Boolean(saved)}
        onEdit={() => {
          setPreferences(saved ?? emptyPreferences);
          setIndex(0);
          setEditing(true);
        }}
        onReset={() => {
          setSessionSaved(null);
          setPreferences(emptyPreferences);
          setIndex(0);
          setEditing(true);
        }}
      />
    );

  const step = steps[Math.min(index, steps.length - 1)];
  const selected = preferences[step.key] as string[];
  const toggle = (value: string) =>
    setPreferences((current) => {
      const baseline = renewStage && !editing && index === 0 && saved && current.stage.length === 0 ? saved : current;
      const values = baseline[step.key] as string[];
      const next = step.single
        ? values.includes(value)
          ? []
          : [value]
        : values.includes(value)
          ? values.filter((item) => item !== value)
          : [...values, value];
      const updated = { ...baseline, [step.key]: next } as Preferences;
      if (step.key === 'stage') {
        if (value !== 'Undergraduate') updated.undergraduateYears = [];
        if (!renewStage || editing) updated.opportunityTypes = [];
      }
      if (step.key === 'undergraduateYears') updated.opportunityTypes = [];
      return updated;
    });
  const complete = () => {
    savePreferences(preferences);
    setSessionSaved(preferences);
    setEditing(false);
  };

  return (
    <section className="personalisation-flow" data-step={step.key}>
      <div className="personalisation-progress">
        <span style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
      </div>
      <p className="eyebrow">
        STEMTRACK PERSONALISE · {index + 1} OF {steps.length}
      </p>
      <h1>{step.question}</h1>
      <p>{step.description}</p>
      {(step.key === 'locations' ? locationGroups.map(group => ({ title: group.region, options: [group.region, ...Object.keys(group.countries)] })) : [{ title: '', options: step.options }]).map(group => (
      <div key={group.title}>
        {group.title && <h2>{group.title}</h2>}
        <div className="preference-choices">
        {group.options.map((option) => (
          <button
            key={option}
            className={selected.includes(option) ? 'selected' : ''}
            aria-pressed={selected.includes(option)}
            onClick={() => toggle(option)}
          >
            {option === group.title ? `All supported countries in ${group.title}` : locationLabel(option)}
            <span aria-hidden="true">{selected.includes(option) ? '✓' : '+'}</span>
          </button>
        ))}
        </div>
      </div>
      ))}
      <div className="personalisation-nav">
        <button
          disabled={index === 0}
          onClick={() => setIndex((value) => value - 1)}
        >
          Back
        </button>
        {index < steps.length - 1 ? (
          <button
            className="btn"
            disabled={selected.length === 0}
            onClick={() => setIndex((value) => value + 1)}
          >
            Continue
            <ArrowRight />
          </button>
        ) : (
          <button
            className="btn"
            disabled={selected.length === 0}
            onClick={complete}
          >
            Build My Track
            <ArrowRight />
          </button>
        )}
      </div>
    </section>
  );
}
