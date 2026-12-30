'use client';
import { useEffect, useId, useState } from 'react';
import { Trophy } from 'lucide-react';
import { scoreText, type DailyGame } from '@/lib/daily-games';
import { games } from './GameArt';

// Only show public score controls on builds with the dedicated, rate-limited binding.
export const sharedScoresEnabled = process.env.STEMTRACK_ARCADE_ENABLED === '1';

type Rankings = {
  configured: boolean;
  local?: boolean;
  rows: { handle: string; score: number }[];
};
export async function playRequest(
  game: DailyGame,
  body: Record<string, unknown>,
) {
  const response = await fetch('/api/arcade?game=' + game, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
  type Result = {
    error?: string;
    day: number;
    local: boolean;
    id: string;
    score: number;
  };
  // A proxy or outage page is not JSON; never surface a parse error.
  const result = (response.headers.get('Content-Type') ?? '').includes('json')
    ? ((await response.json().catch(() => null)) as Result | null)
    : null;
  if (!response.ok || !result)
    throw Error(result?.error || 'Leaderboard unavailable');
  return result;
}

export function Leaderboard() {
  return sharedScoresEnabled ? <SharedLeaderboard /> : null;
}

function SharedLeaderboard() {
  const [game, pick] = useState<DailyGame>('relay');
  const [period, periodSet] = useState('all');
  const [data, set] = useState<Rankings | null>(null);
  const [revision, refresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const update = (event: Event) => {
      pick((event as CustomEvent<DailyGame>).detail);
      refresh((n) => n + 1);
    };
    window.addEventListener('arcade-result', update);
    fetch('/api/arcade?game=' + game + '&period=' + period, {
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) throw Error('offline');
        return r.json() as Promise<Rankings>;
      })
      .then((v) => {
        if (!controller.signal.aborted) set(v);
      })
      .catch(() => {
        if (!controller.signal.aborted) set({ configured: false, rows: [] });
      });
    return () => {
      controller.abort();
      window.removeEventListener('arcade-result', update);
    };
  }, [game, period, revision]);
  return (
    <section className="rankings" aria-label="Arcade leaderboard">
      <header className="station-heading">
        <h2>
          <Trophy size={21} /> Leaderboard
        </h2>
        <select
          aria-label="Leaderboard period"
          value={period}
          onChange={(e) => {
            set(null);
            periodSet(e.target.value);
          }}
        >
          <option value="all">All time</option>
          <option value="today">Today (UTC)</option>
        </select>
      </header>
      <fieldset className="feed-tabs" aria-label="Leaderboard game">
        <legend className="sr-only">Leaderboard game</legend>
        {(Object.keys(games) as DailyGame[]).map((g) => (
          <button
            key={g}
            aria-pressed={g === game}
            onClick={() => {
              if (g !== game) {
                set(null);
                pick(g);
              }
            }}
          >
            {games[g].title}
          </button>
        ))}
      </fieldset>
      <div aria-live="polite">
        {!data ? (
          <p>Loading scores…</p>
        ) : !data.configured ? (
          <p>
            Shared scores are unavailable. You can still play on this device.
          </p>
        ) : (
          <>
            <p>
              {data.local ? 'Local preview · ' : ''}
              {game === 'sum'
                ? 'Most correct answers in 60 seconds'
                : 'Fastest solve'}{' '}
              · Best per nickname
            </p>
            {data.rows.length ? (
              <ol>
                {data.rows.map((r, i) => (
                  <li key={r.handle}>
                    <span>{i + 1}</span> <b>{r.handle}</b>{' '}
                    <strong>{scoreText(game, r.score)}</strong>
                  </li>
                ))}
              </ol>
            ) : (
              <p>No scores yet. Play a timed round to post the first.</p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
export function PublishScore({
  id,
  game,
  local,
}: {
  id: string;
  game: DailyGame;
  local: boolean;
}) {
  const field = useId();
  const [name, change] = useState('');
  const [status, say] = useState('');
  const [busy, block] = useState(false);
  if (status === 'posted')
    return (
      <output>
        Score posted to the {local ? 'local' : 'public'} leaderboard.
      </output>
    );
  return (
    <form
      className="rank-form"
      onSubmit={async (event) => {
        event.preventDefault();
        block(true);
        try {
          await playRequest(game, { action: 'publish', name, id });
          say('posted');
          window.dispatchEvent(
            new CustomEvent('arcade-result', { detail: game }),
          );
        } catch (e) {
          say(e instanceof Error ? e.message : 'Unable to post score.');
        } finally {
          block(false);
        }
      }}
    >
      <label htmlFor={field}>
        {local ? 'Local preview only.' : 'Public score.'} Choose a nickname, not
        your real name.
      </label>
      <div>
        <input
          required
          maxLength={16}
          minLength={3}
          id={field}
          placeholder="Nickname"
          autoComplete="off"
          value={name}
          onChange={(e) => change(e.target.value)}
        />
        <button disabled={busy} className="btn">
          Post score
        </button>
      </div>
      {status && <output>{status}</output>}
    </form>
  );
}
