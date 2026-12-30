'use client';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Clock3,
  Flame,
  Gamepad2,
  Lightbulb,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  complete,
  utcDay,
  validRecord,
  type RecordDay,
} from '@/lib/signal';
import {
  connected,
  directions,
  ports,
  relayBoard,
  rotate,
  solved,
  clues,
  lockCode,
  scoreText,
  sprint,
  type DailyGame,
} from '@/lib/daily-games';
import { games, GameButton, GameArt, type GameName } from './GameArt';
import {
  Leaderboard,
  PublishScore,
  playRequest,
  sharedScoresEnabled,
} from './Leaderboard';
import { AppLink } from '@/components/shared/AppLink';

const key = (game: GameName) => 'stemtrack:' + game + ':v1';
function load(game: GameName) {
  try {
    const d = JSON.parse(localStorage.getItem(key(game)) || 'null');
    return validRecord(d, utcDay());
  } catch {}
  return null;
}
// Older records only know the last unbroken streak.
function played(record?: RecordDay | null): number[] {
  if (!record) return [];
  if (Array.isArray(record.played))
    return record.played.filter(Number.isSafeInteger).slice(-7);
  return Array.from(
    { length: Math.min(7, record.streak) },
    (_, i) => record.day - i,
  );
}
function time(n: number) {
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
}
const how = {
  relay: 'Rotate the tiles to connect IN to OUT through all 16 tiles.',
  sum: 'Solve as many as you can in 60 seconds. Type the answer or use the keypad. Each correct answer advances automatically.',
  signal:
    'Find four distinct digits from 1 to 8. Submit a guess, then use the position clues to crack the code.',
};
type Round = {
  day: number;
  practice: number;
  started: number;
  id?: string;
  local?: boolean;
};
function Play({
  game,
  day,
  titleId,
  onComplete,
  close,
}: {
  game: DailyGame;
  day: number;
  titleId: string;
  onComplete: (value: RecordDay) => boolean;
  close: () => void;
}) {
  const [round, set] = useState<Round | null>(null);
  const [busy, toggle] = useState(false);
  const [message, say] = useState('');
  const practice = useRef(0);
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    if (round) title.current?.focus();
  }, [round]);
  async function start(solo = false) {
    if (solo || !sharedScoresEnabled) {
      set({
        day: utcDay(),
        practice: solo ? ++practice.current : 0,
        started: performance.now(),
      });
      return;
    }
    toggle(true);
    try {
      const result = await playRequest(game, { action: 'start' });
      set({
        day: result.day,
        id: result.id,
        local: result.local,
        started: performance.now(),
        practice: 0,
      });
    } catch {
      say('Leaderboard unavailable. Your result stays on this device.');
      set({ day: utcDay(), started: performance.now(), practice: 0 });
    } finally {
      toggle(false);
    }
  }
  return (
    <div className="puzzle-content">
      <header>
        <span>{round?.practice ? 'Practice' : 'Daily challenge'}</span>
        <button aria-label="Close game" onClick={close}>
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <h2 id={titleId} ref={title} tabIndex={-1}>
        {games[game].title}
      </h2>
      {round ? (
        <RoundBoard
          key={round.started}
          game={game}
          round={round}
          onComplete={onComplete}
          again={start}
        />
      ) : (
        <div className="game-intro">
          <GameArt game={game} />
          <p>{how[game]}</p>
          <button className="btn" disabled={busy} onClick={() => start()}>
            {busy ? 'Starting…' : 'Start timed round'}
          </button>
          <button
            className="text-button"
            disabled={busy}
            onClick={() => start(true)}
          >
            Play a practice round
          </button>
          <p>
            Daily puzzle ·{' '}
            {new Date(day * 86400000).toLocaleDateString('en-GB', {
              timeZone: 'UTC',
              day: 'numeric',
              month: 'short',
            })}{' '}
            · Sharing is optional.
          </p>
        </div>
      )}
      {message && <output>{message}</output>}
    </div>
  );
}
function RoundBoard({
  game,
  round,
  onComplete,
  again,
}: {
  game: DailyGame;
  round: Round;
  onComplete: (value: RecordDay) => boolean;
  again: (solo: boolean) => void;
}) {
  const { day, practice, started, id } = round;
  const circuit = game === 'relay',
    sum = game === 'sum';
  const [board] = useState(() => relayBoard(day, practice));
  const [tiles, setTiles] = useState(board.tiles);
  const [hint, setHint] = useState(false);
  const [elapsed, tick] = useState(0);
  const [moves, move] = useState(0);
  const [entry, type] = useState('');
  const [guesses, record] = useState<string[]>([]);
  const [notice, say] = useState('');
  const [shared, share] = useState(false);
  const [score, win] = useState<number | null>(null);
  const [rank, ranked] = useState<number | null>(null);
  const [streak, save] = useState(0);
  const [helped, help] = useState(false);
  const answers = useRef<number[]>([]);
  const result = useRef<HTMLHeadingElement>(null);
  const finished = score !== null;
  useEffect(() => {
    if (finished) result.current?.focus();
  }, [finished]);
  const grid = useRef<HTMLDivElement>(null);
  function steer(event: React.KeyboardEvent, index: number) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[
      event.key
    ];
    if (!step) return;
    const next = index + step;
    // Stay on the board, and do not wrap from one row into the next.
    if (
      next < 0 ||
      next > 15 ||
      (Math.abs(step) === 1 && Math.floor(next / 4) !== Math.floor(index / 4))
    )
      return;
    event.preventDefault();
    grid.current?.querySelectorAll('button')[next]?.focus();
  }
  const done = useRef(false);
  const code = lockCode(day, practice);
  const question = sprint(day, moves, practice);
  const lit = connected(tiles, board.start);
  const wrong = tiles.findIndex((mask, i) => mask !== board.solution[i]);
  const [flash, bump] = useState(0);
  function finish(proof: unknown) {
    if (done.current) return;
    done.current = true;
    const seconds = (performance.now() - started) / 1000;
    const value = sum
      ? answers.current.length
      : Math.max(1, Math.ceil(seconds * 10));
    win(value);
    say('');
    if (!value || practice) return;
    if (day === utcDay()) {
      const last = load(game);
      const best =
        last?.day === day && last.score
          ? (sum ? Math.max : Math.min)(value, last.score)
          : value;
      const progress = complete(last, day);
      save(progress.streak);
      if (!onComplete({ ...progress, score: best }))
        say('Storage unavailable. Streak only saved for this visit.');
    }
    if (id && !helped)
      playRequest(game, { action: 'finish', id, proof })
        .then((v) => ranked(v.score))
        .catch(() =>
          say(
            'Score kept on this device. The server couldn’t verify the round.',
          ),
        );
  }
  useEffect(() => {
    if (score !== null) return;
    const timer = setInterval(() => {
      const passed = performance.now() - started;
      tick(Math.floor(passed / 1000));
      if (sum && passed >= 60000) finish(answers.current);
    }, 100);
    return () => clearInterval(timer);
  });
  function turn(index: number) {
    setHint(false);
    move((m) => m + 1);
    const next = tiles.map((mask, i) => (i === index ? rotate(mask) : mask));
    setTiles(next);
    if (solved(next, board.start, board.end)) finish(next);
  }
  function input(k: string) {
    if (done.current || circuit) return;
    if (sum && performance.now() - started >= 60000) {
      finish(answers.current);
      return;
    }
    if (k === 'Backspace') {
      type(entry.slice(0, -1));
      say('');
      return;
    }
    if (sum) {
      if (!/^[0-9]$/.test(k)) return;
      const next = entry + k;
      if (String(question.answer) === next) {
        answers.current.push(question.answer);
        type('');
        move((m) => m + 1);
        say('');
        return;
      }
      if (next.length >= String(question.answer).length) {
        type('');
        say('Try again');
        bump((n) => n + 1);
        return;
      }
      say('');
      type(next);
      return;
    }
    if (k === 'Enter' && entry.length === 4) {
      if (entry === code) {
        finish(entry);
        return;
      }
      record([entry, ...guesses]);
      move((m) => m + 1);
      type('');
      say('');
      return;
    }
    if (/^[1-8]$/.test(k) && entry.length < 4) {
      if (entry.includes(k)) {
        say('Use each digit once.');
        return;
      }
      type(entry + k);
      say('');
    }
  }
  useEffect(() => {
    if (circuit || score !== null) return;
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
      if (e.key === 'Enter' && (game !== 'signal' || entry.length !== 4))
        return;
      if (/^(?:[0-9]|Backspace|Enter)$/.test(e.key)) {
        e.preventDefault();
        input(e.key);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  if (score !== null)
    return (
      <div className="win">
        <GameArt game={game} />
        {/* Focus lands here when the board unmounts, and the result is read out. */}
        <h3 ref={result} tabIndex={-1}>
          <span className="sr-only">Round over. </span>
          {scoreText(game, rank ?? score)}
        </h3>
        <p>
          {practice
            ? 'Practice complete'
            : score === 0
              ? 'Time’s up'
              : streak
                ? streak + ' day streak'
                : 'Daily round complete'}
          {helped ? ' · Hint used, unranked' : ''}
        </p>
        {notice && <output>{notice}</output>}
        {rank && id ? (
          <PublishScore game={game} id={id} local={!!round.local} />
        ) : null}
        <button className="btn" onClick={() => again(true)}>
          Play a practice round
        </button>
        <button
          className="text-button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(
                [
                  'STEMTRACK',
                  games[game].title,
                  practice
                    ? 'Practice'
                    : new Date(day * 86400000).toISOString().slice(0, 10),
                  scoreText(game, rank ?? score),
                  'https://stemtrack.org/games',
                ].join(' · '),
              );
              share(true);
            } catch {
              say('Copy unavailable.');
            }
          }}
        >
          {shared ? 'Copied' : 'Copy result'}
        </button>
      </div>
    );
  return (
    <>
      <p>{how[game]}</p>
      <div className="puzzle-stats">
        <span>
          {circuit
            ? lit.size + ' / 16 connected'
            : sum
              ? moves + ' correct'
              : 'Guess ' + (moves + 1)}
        </span>
        <span role="timer" aria-label={sum ? 'Time left' : 'Time taken'}>
          <Clock3 size={15} aria-hidden="true" />
          {time(sum ? Math.max(0, 60 - elapsed) : elapsed)}
        </span>
      </div>
      {circuit ? (
        <>
          <p className="sr-only">
            The board is 4 by 4. Arrow keys move between tiles.
          </p>
          <div className="circuits" ref={grid}>
            {tiles.map((mask, i) => (
              <button
                key={i}
                type="button"
                className={
                  (lit.has(i) ? 'powered ' : '') +
                  (hint && wrong === i ? 'nudge' : '')
                }
                onClick={() => turn(i)}
                onKeyDown={(event) => steer(event, i)}
                aria-label={[
                  i === board.start
                    ? 'Input'
                    : i === board.end
                      ? 'Output'
                      : 'Tile',
                  i + 1,
                  directions.filter((_, s) => mask & ports[s]).join(' and '),
                  lit.has(i) ? 'connected' : 'unpowered',
                ].join(' ')}
              >
                {i === board.start && <small>IN</small>}
                {i === board.end && <small>OUT</small>}
                <svg viewBox="0 0 60 60" aria-hidden="true">
                  {ports.map((port, k) =>
                    mask & port ? (
                      <path
                        key={port}
                        transform={'rotate(' + k * 90 + ' 30 30)'}
                        d="M30 -1V30"
                        stroke="currentColor"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                    ) : null,
                  )}
                  <circle
                    cx="30"
                    cy="30"
                    r="7"
                    stroke="currentColor"
                    strokeWidth="3"
                    fill="var(--white)"
                  />
                </svg>
              </button>
            ))}
          </div>
          <div className="puzzle-tools">
            <button
              onClick={() => {
                setHint(!hint);
                help(true);
              }}
            >
              <Lightbulb size={16} />
              {hint ? 'Hide hint' : 'Hint (unranked)'}
            </button>
            <button
              onClick={() => {
                setTiles(board.tiles);
                setHint(false);
              }}
            >
              <RotateCcw size={15} />
              Reset board
            </button>
          </div>
          {hint && (
            <output>
              Tile {wrong + 1} should point{' '}
              {directions
                .filter((_, s) => board.solution[wrong] & ports[s])
                .join(' and ')}
              .
            </output>
          )}
        </>
      ) : (
        <>
          {sum ? (
            <div className="arithmetic">
              <div className="clock-bar">
                <i
                  style={{
                    transform: 'scaleX(' + Math.max(0, 1 - elapsed / 60) + ')',
                  }}
                />
              </div>
              <div key={moves} aria-hidden="true">
                {question.question} = <strong>{entry || '?'}</strong>
              </div>
              {/* Announce each new sum once, not every typed digit. */}
              <p className="sr-only" aria-live="assertive" aria-atomic="true">
                {question.question}
              </p>
            </div>
          ) : (
            <>
              <div className="code-legend">
                ✓ In place · ↔ Wrong place · × Absent
              </div>
              <div className="attempts" aria-live="polite">
                {guesses.length ? (
                  guesses.map((guess, n) => (
                    <div className="code-row" key={guesses.length - n}>
                      {clues(code, guess).map((clue, i) => (
                        <span
                          className={clue}
                          key={i}
                          aria-label={guess[i] + ' ' + clue}
                        >
                          {guess[i]}{' '}
                          <small>
                            {clue === 'locked'
                              ? '✓'
                              : clue === 'misplaced'
                                ? '↔'
                                : '×'}
                          </small>
                        </span>
                      ))}
                    </div>
                  ))
                ) : (
                  <p>Your guesses will appear here.</p>
                )}
              </div>
              <div className="code-row draft">
                {Array.from(entry.padEnd(4, '–'), (v, i) => (
                  <span key={i}>{v}</span>
                ))}
              </div>
            </>
          )}
          <output key={flash}>{notice}</output>
          <div className={'arc-keys ' + game}>
            {Array.from(sum ? '1234567890' : '12345678', (d) => (
              <button
                type="button"
                key={d}
                onClick={() => input(d)}
                disabled={!sum && entry.includes(d)}
              >
                {d}
              </button>
            ))}
            <button
              aria-label="Delete digit"
              onClick={() => input('Backspace')}
            >
              ⌫
            </button>
            {!sum && (
              <button
                disabled={entry.length !== 4}
                onClick={() => input('Enter')}
              >
                Check code
              </button>
            )}
          </div>
        </>
      )}
    </>
  );
}
export function DailyGames({ full = false }: { full?: boolean }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [game, setGame] = useState<DailyGame | null>(null);
  const titleId = useId();
  const [day, setDay] = useState(0);
  const [progress, setProgress] = useState<
    Partial<Record<GameName, RecordDay | null>>
  >({});
  useLayoutEffect(() => {
    if (game && !modal.current?.open) modal.current?.showModal();
  }, [game]);
  useEffect(() => {
    function refresh() {
      if (!modal.current?.open) setDay(utcDay());
      setProgress({
        sum: load('sum'),
        relay: load('relay'),
        signal: load('signal'),
      });
    }
    refresh();
    const next = setInterval(() => {
      if (day !== utcDay()) refresh();
    }, 30000);
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(next);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [day]);
  const count = Object.values(progress).filter((p) => p?.day === day).length;
  function onComplete(g: GameName, value: RecordDay) {
    const previous = played(load(g) ?? progress[g]).filter(
      (n) => n < value.day && n > value.day - 7,
    );
    value = { ...value, played: [...previous, value.day] };
    setProgress((p) => ({ ...p, [g]: value }));
    try {
      localStorage.setItem(key(g), JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }
  return (
    <section className={'daily-games' + (full ? ' games-page' : '')}>
      <header className="station-heading">
        <h2>
          <Gamepad2 size={23} />
          {full ? "Today's puzzles" : 'Arcade'}
        </h2>
        <span className="game-total" title="Daily puzzles completed">
          <Flame size={16} />
          {count}/3<span className="sr-only"> completed today</span>
        </span>
      </header>
      <div className="game-rack">
        {(['relay', 'sum', 'signal'] as const).map((g) => {
          const v = progress[g];
          return (
            <GameButton
              key={g}
              game={g}
              full={full}
              done={v?.day === day}
              streak={v && v.day >= day - 1 ? v.streak : 0}
              onClick={() => {
                setDay(utcDay());
                setGame(g);
              }}
            />
          );
        })}
      </div>
      {!full && (
        <AppLink className="rack-link" href="/games">
          All games & progress <ArrowUpRight size={15} />
        </AppLink>
      )}
      {full && (
        <section className="scorebook">
          <h2>Your week</h2>
          {(Object.keys(games) as GameName[]).map((g) => {
            const d = progress[g];
            return (
              <div key={g}>
                <strong>{games[g].title}</strong>
                <span className={'week-dots game-' + g}>
                  {Array.from({ length: 7 }, (_, i) => {
                    const date = day + i - 6;
                    const complete = played(d).includes(date);
                    const label = new Date(date * 86400000).toLocaleDateString(
                      'en-GB',
                      {
                        timeZone: 'UTC',
                        day: 'numeric',
                        month: 'short',
                        weekday: 'short',
                      },
                    );
                    return (
                      <span
                        key={i}
                        className={complete ? 'played' : ''}
                        title={
                          label + (complete ? ' · Played' : ' · No result')
                        }
                      >
                        <span className="sr-only">
                          {label}
                          {complete ? ' completed' : ' no result'}
                        </span>
                        <span aria-hidden="true">{day ? label[0] : '·'}</span>
                      </span>
                    );
                  })}
                </span>
                <span>
                  {d?.day === day
                    ? d.score
                      ? scoreText(g, d.score)
                      : d.seconds
                        ? time(d.seconds)
                        : 'Solved'
                    : 'To play'}
                </span>
                <span>
                  {d && d.day >= day - 1 ? d.streak : 0}{' '}
                  {d?.streak === 1 && d.day >= day - 1 ? 'day' : 'days'}
                </span>
              </div>
            );
          })}
          <p>
            Streaks stay on this device. New puzzles arrive at midnight UTC.
            Practice rounds don’t affect your streaks.
          </p>
        </section>
      )}
      {full && <Leaderboard />}
      <dialog
        className="puzzle-dialog"
        ref={modal}
        aria-labelledby={titleId}
        onClose={() => {
          setGame(null);
          setDay(utcDay());
        }}
      >
        {game && (
          <Play
            game={game}
            day={day}
            titleId={titleId}
            onComplete={(v) => onComplete(game, v)}
            close={() => modal.current?.close()}
          />
        )}
      </dialog>
    </section>
  );
}
