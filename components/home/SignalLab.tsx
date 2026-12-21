'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Play, X } from 'lucide-react';
import { AppLink } from '@/components/shared/AppLink';
import {
  complete,
  initialSignal,
  puzzle,
  utcDay,
  wave,
  type Progress,
} from '@/lib/signal';
import { WaveField } from './WaveField';

const key = 'stemtrack:signal:v1';
const controls = [
  {
    id: 'cycles',
    label: 'Cycles',
    min: 1,
    max: 6,
    step: 1,
    tip: 'Count the repeating peaks.',
  },
  {
    id: 'amplitude',
    label: 'Amplitude',
    min: 1,
    max: 5,
    step: 1,
    tip: 'Match the peak height.',
  },
  {
    id: 'phase',
    label: 'Phase',
    min: 0,
    max: 315,
    step: 45,
    tip: 'Slide the peaks into alignment.',
  },
] as const;
function readProgress() {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (
      Number.isSafeInteger(v?.day) &&
      Number.isSafeInteger(v?.streak) &&
      v.streak > 0
    )
      return v as Progress;
  } catch {
    /* Private browsing may disable storage. */
  }
  return null;
}
export function SignalLab() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [day, setDay] = useState(0);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [practice, setPractice] = useState(0);
  const [signal, setSignal] = useState(initialSignal);
  const [hint, setHint] = useState(false);
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    const refresh = () => {
      const today = utcDay();
      setDay(today);
      setProgress(readProgress());
      if (!dialog.current?.open) {
        setPractice(0);
        setSignal(initialSignal);
        setHint(false);
      }
    };
    refresh();
    const resume = () => {
      if (!document.hidden && !dialog.current?.open && utcDay() !== day)
        refresh();
    };
    document.addEventListener('visibilitychange', resume);
    return () => document.removeEventListener('visibilitychange', resume);
  }, [day]);
  const dailyDone = progress?.day === day;
  const target = puzzle(day, practice);
  const matched = controls.filter((c) => target[c.id] === signal[c.id]).length;
  const solved = (!practice && dailyDone) || matched === 3;
  const streak = progress && progress.day >= day - 1 ? progress.streak : 0;
  function tune(id: keyof typeof signal, value: number) {
    const next = { ...signal, [id]: value };
    setSignal(next);
    if (!practice && controls.every((c) => target[c.id] === next[c.id])) {
      const result = complete(readProgress() ?? progress, day);
      setProgress(result);
      try {
        localStorage.setItem(key, JSON.stringify(result));
      } catch {
        setTemporary(true);
      }
    }
  }
  function open() {
    if (utcDay() !== day) {
      setDay(utcDay());
      setSignal(initialSignal);
      setPractice(0);
      setHint(false);
    }
    dialog.current?.showModal();
  }
  const shown = solved ? target : signal;
  return (
    <>
      <button
        type="button"
        className="signal-launch"
        aria-haspopup="dialog"
        onClick={open}
      >
        <WaveField />
        <span className="lab-kicker">Daily challenge</span>
        <span className="lab-title">Signal Lab</span>
        <span className="lab-score">
          {streak ? streak + ' day streak' : 'Wave puzzle'}
        </span>
        <span className="lab-play">
          {dailyDone ? (
            <Check size={16} />
          ) : (
            <Play size={14} fill="currentColor" />
          )}
          {dailyDone ? 'Daily solved' : 'Play now'}
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="signal-title"
        aria-describedby="signal-help"
        className="signal-dialog"
      >
        <button
          type="button"
          className="lab-close"
          aria-label="Close challenge"
          onClick={() => dialog.current?.close()}
        >
          <X size={20} />
        </button>
        <div className="lab-kicker">
          {practice ? 'Practice ' + practice : 'Daily challenge · UTC'}
        </div>
        <h2 id="signal-title">
          {solved ? 'Signal matched' : 'Match the signal'}
        </h2>
        <p id="signal-help">
          {solved
            ? 'You matched the number of cycles, peak height and horizontal shift.'
            : 'Tune the solid wave to match the dashed target. Use the sliders or arrow keys.'}
        </p>
        <div className="lab-scope">
          <svg
            viewBox="0 0 360 140"
            aria-label={
              'Target wave. ' +
              controls
                .map(
                  (c) =>
                    c.label +
                    ' ' +
                    (target[c.id] === shown[c.id]
                      ? 'matched'
                      : target[c.id] > shown[c.id]
                        ? 'higher'
                        : 'lower'),
                )
                .join(', ')
            }
          >
            <path d="M0 70H360" stroke="#739583" />
            <path
              d={wave(target)}
              stroke="#f5f6ef"
              strokeDasharray="5 4"
              fill="none"
              strokeWidth="2"
            />
            <path
              d={wave(shown)}
              stroke="#d8ff52"
              fill="none"
              strokeWidth="2.4"
            />
          </svg>
          <div aria-live="polite">
            {solved ? '3 / 3 matched' : matched + ' / 3 matched'}
          </div>
        </div>
        {solved ? (
          <div className="lab-result">
            <strong>
              {target.cycles} cycles · Amplitude {target.amplitude} · Phase{' '}
              {target.phase}°
            </strong>
            <p>
              {practice
                ? 'Practice complete.'
                : streak +
                  ' day streak. The next daily signal arrives at midnight UTC.'}{' '}
              {temporary && 'Progress is only available in this tab.'}
            </p>
            <p>
              Chip engineers compare measured waveforms with expected signals to
              spot timing errors.{' '}
              <AppLink href="/industries/semiconductors">
                Explore semiconductors <ArrowRight size={15} />
              </AppLink>
            </p>
            <button
              type="button"
              onClick={() => {
                setSignal(initialSignal);
                setPractice((n) => (n % 139) + 1);
                setHint(false);
              }}
            >
              Play a practice round
            </button>
          </div>
        ) : (
          <>
            {controls.map((c) => (
              <label key={c.id} className="lab-control">
                {c.label}
                <input
                  type="range"
                  aria-label={c.label}
                  min={c.min}
                  max={c.max}
                  step={c.step}
                  value={signal[c.id]}
                  onChange={(e) => tune(c.id, e.currentTarget.valueAsNumber)}
                />
                <span>
                  {signal[c.id]}
                  {c.id === 'phase' ? '°' : ''}
                </span>
              </label>
            ))}
            <button
              className="lab-hint"
              type="button"
              onClick={() => setHint(!hint)}
              aria-expanded={hint}
            >
              {hint ? 'Hide hint' : 'Get a hint'}
            </button>
            {hint && (
              <output>
                {controls.find((c) => target[c.id] !== signal[c.id])?.tip}
              </output>
            )}
          </>
        )}
      </dialog>
    </>
  );
}
