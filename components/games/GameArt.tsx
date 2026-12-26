import { Check, ChevronRight } from 'lucide-react';
import type { DailyGame } from '@/lib/daily-games';
export type GameName = DailyGame;
// Small drawings built from the same three puzzles the student plays.
export function GameArt({ game }: { game: GameName }) {
  return (
    <svg
      className="game-art"
      viewBox="0 0 96 80"
      fill="none"
      aria-hidden="true"
    >
      {game === 'relay' ? (
        <g
          transform="translate(46 38) scale(1 .65) rotate(-43)"
          strokeLinejoin="round"
        >
          {[10, 4, -2].map((y, i) => (
            <rect
              key={y}
              x="-29"
              y={-29 + y}
              width="58"
              height="58"
              rx="8"
              stroke="#70ecba"
              fill={['#125743', '#238966', '#113c30'][i]}
              strokeWidth="1.5"
            />
          ))}
          <path
            d="M-29 0H-11V-17H13V1H0V15H29"
            stroke="#73ffb4"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M-29 0H-11V-17H13V1H0V15H29"
            stroke="#d8ffab"
            strokeWidth="1.5"
          />
          {[
            [13, -17],
            [-11, 0],
            [0, 15],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="4" fill="#d8ffcb" />
          ))}
        </g>
      ) : game === 'sum' ? (
        <g transform="translate(48 40) rotate(12)">
          {['+', '−', '×', '='].map((v, i) => (
            <g
              key={v}
              transform={
                'translate(' +
                ((i % 2) * 29 - 15) +
                ' ' +
                (Math.floor(i / 2) * 28 - 15) +
                ')'
              }
            >
              <rect
                x="-12"
                y="-8"
                width="24"
                height="24"
                rx="6"
                fill="#7255c2"
                stroke="#aa96ff"
              />
              <rect
                x="-12"
                y="-12"
                width="24"
                height="24"
                rx="6"
                fill={i === 3 ? '#6951b3' : '#ded1ff'}
                stroke="#e3d5ff"
              />
              <text
                y="6"
                textAnchor="middle"
                fontSize="19"
                fontWeight="bold"
                fill={i === 3 ? 'white' : '#62469a'}
              >
                {v}
              </text>
            </g>
          ))}
        </g>
      ) : (
        <g transform="rotate(-12 48 40)">
          {Array.from({ length: 9 }, (_, i) => (
            <path
              key={i}
              d={
                'M6 ' +
                (37 + i) +
                ' C24 ' +
                (36 + i * 2) +
                ' 22 ' +
                (9 + i) +
                ' 34 ' +
                (9 + i) +
                ' S47 ' +
                (70 - i) +
                ' 60 ' +
                (70 - i) +
                ' S70 ' +
                (38 - i) +
                ' 91 ' +
                (38 - i)
              }
              stroke={i < 3 ? '#ffe7a1' : '#ffa552'}
              strokeWidth="1.45"
              opacity={1 - i * 0.06}
            />
          ))}
          <circle cx="34" cy="9" r="3" fill="#fff4d2" />
          <circle cx="60" cy="70" r="3" fill="#ffb365" />
        </g>
      )}
    </svg>
  );
}
export const games = {
  relay: { title: 'Circuit', subtitle: 'Spatial logic' },
  sum: { title: 'Sum Sprint', subtitle: '60-second arithmetic' },
  signal: { title: 'Signal Lock', subtitle: 'Code deduction' },
};
export function GameButton({
  game,
  full,
  done,
  streak,
  onClick,
}: {
  game: GameName;
  full?: boolean;
  done: boolean;
  streak: number;
  onClick: () => void;
}) {
  return (
    <button
      className={'game-launch game-' + game}
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
    >
      {full ? (
        <span className="playfield" aria-hidden="true">
          <GameArt game={game} />
        </span>
      ) : (
        <GameArt game={game} />
      )}
      <span>
        <strong>{games[game].title}</strong>
        {full && (
          <span className="aim">
            {
              {
                relay: 'Connect all 16 tiles.',
                sum: 'Race the 60-second clock.',
                signal: 'Crack the four-digit code.',
              }[game]
            }
          </span>
        )}
        <small>
          {full
            ? done
              ? 'Play again'
              : 'Play today'
            : done
              ? 'Solved today'
              : games[game].subtitle}
          {!full && streak > 0 ? ' · ' + streak + 'd streak' : ''}
        </small>
      </span>
      <i>{done ? <Check size={17} /> : <ChevronRight size={18} />}</i>
    </button>
  );
}
