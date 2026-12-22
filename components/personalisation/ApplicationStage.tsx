'use client';

import { useEffect, useState } from 'react';

export const stages = [
  'Interested',
  'Applied',
  'Interviewing',
  'Offer',
  'Closed',
] as const;
type Stage = (typeof stages)[number];

export function ApplicationStage({
  id,
  title,
  onStage,
}: {
  id: string;
  title: string;
  onStage?: (value: Stage) => void;
}) {
  const key = `stemtrack-application-stage:${id}`;
  const [feedback, setFeedback] = useState<{
    message: string;
    stage: Stage;
  } | null>(null);
  const [stage, setStage] = useState<Stage>('Interested');

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem(key);
        setStage(stages.find((option) => option === saved) ?? 'Interested');
      } catch {
        setStage('Interested');
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [key]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 2300);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  return (
    <div className="application-stage" data-stage={stage.toLowerCase()}>
      <label>
        <span className="sr-only">Application stage for {title}</span>
        <select
          value={stage}
          onChange={(event) => {
            const next = event.target.value as Stage;
            setStage(next);
            onStage?.(next);
            try {
              localStorage.setItem(key, next);
              setFeedback({ message: 'Stage saved', stage: next });
            } catch {
              setFeedback({
                message: 'Stage changed for this visit',
                stage: next,
              });
            }
          }}
        >
          {stages.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>
      <div className="application-stage__progress" aria-hidden="true">
        {stages.slice(0, 4).map((step, index) => (
          <i
            key={step}
            data-reached={stage !== 'Closed' && index <= stages.indexOf(stage)}
          />
        ))}
      </div>
      <output className="application-stage__feedback">
        {feedback && (
          <span key={feedback.stage}>
            {feedback.message}
            <span className="sr-only">. {feedback.stage}.</span>
          </span>
        )}
      </output>
    </div>
  );
}
