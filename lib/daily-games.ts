// Bit masks run clockwise from north. A circuit has exactly one entry and one exit.
export const ports = [1, 2, 4, 8];
export const directions = ['up', 'right', 'down', 'left'];
export type DailyGame = 'relay' | 'sum' | 'signal';
export function randomStream(seed: number) {
  let s = seed >>> 0;
  return (limit: number) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return Math.floor((s / 4294967296) * limit);
  };
}
function shuffle<T>(items: T[], next: (n: number) => number) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = next(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
export const rotate = (mask: number) => ((mask << 1) & 15) | (mask >> 3);
function neighbour(index: number, side: number) {
  if ((side === 1 && index % 4 === 3) || (side === 3 && index % 4 === 0))
    return -1;
  return index + [-4, 1, 4, -1][side];
}
export function relayBoard(day: number, practice = 0) {
  const next = randomStream(Math.imul(day, 7919) + Math.imul(practice, 104729));
  // Construct a complete path before scrambling. Mirroring changes the terminals too.
  const path = [0];
  function extend(): boolean {
    if (path.length === 16) return path[15] % 4 === 3;
    const last = path[path.length - 1];
    for (const side of shuffle([0, 1, 2, 3], next)) {
      const index = neighbour(last, side);
      if (index < 0 || index > 15 || path.includes(index)) continue;
      path.push(index);
      if (extend()) return true;
      path.pop();
    }
    return false;
  }
  if (!extend()) throw Error('Invalid circuit');
  if (next(2))
    path.forEach((id, i) => {
      path[i] = id ^ 12;
    });
  const start = path[0],
    end = path[15];
  const solution = Array<number>(16).fill(0);
  solution[start] = 8;
  solution[end] = 2;
  for (let i = 1; i < 16; i++) {
    const from = path[i - 1],
      to = path[i];
    const side = [-4, 1, 4, -1].indexOf(to - from);
    solution[from] |= ports[side];
    solution[to] |= ports[(side + 2) % 4];
  }
  const tiles = solution.map((mask) => {
    for (let i = next(4); i > 0; i--) mask = rotate(mask);
    return mask;
  });
  // Ensure the starting position actually needs work.
  if (connected(tiles, start).size === 16) tiles[start] = rotate(tiles[start]);
  return { tiles, solution, start, end };
}
export function connected(tiles: number[], start: number) {
  const lit = new Set<number>();
  if (!(tiles[start] & 8)) return lit;
  lit.add(start);
  for (const i of lit)
    ports.forEach((port, s) => {
      const n = neighbour(i, s);
      if (tiles[i] & port && tiles[n] & ports[(s + 2) % 4]) lit.add(n);
    });
  return lit;
}
export function solved(tiles: number[], start: number, end: number) {
  return !!(tiles[end] & 2) && connected(tiles, start).size === 16;
}
// Everyone gets the same sequence on a UTC day. Four-question sets cover all operators.
export function sprint(day: number, index: number, practice = 0) {
  const next = randomStream(
    Math.imul(day, 9137) +
      Math.imul(practice, 7933) +
      Math.imul(Math.floor(index / 4), 15073),
  );
  const operators = shuffle(['+', '−', '×', '÷'], next);
  const op = operators[index % 4],
    limit = Math.min(90, 30 + Math.floor(index / 8) * 15);
  const a = 10 + next(limit),
    b = 2 + next(limit),
    c = 2 + next(11),
    d = 2 + next(index < 12 ? 9 : 14);
  switch (op) {
    case '+':
      return { question: a + ' + ' + b, answer: a + b };
    case '−':
      return { question: a + b + ' − ' + b, answer: a };
    case '×':
      return { question: c + ' × ' + d, answer: c * d };
    default:
      return { question: c * d + ' ÷ ' + c, answer: d };
  }
}
export function lockCode(day: number, practice = 0) {
  return shuffle(
    [1, 2, 3, 4, 5, 6, 7, 8],
    randomStream(Math.imul(day, 48271) + Math.imul(practice, 11117)),
  )
    .slice(0, 4)
    .join('');
}
export function validGuess(guess: string) {
  return /^[1-8]{4}$/.test(guess) && new Set(guess).size === 4;
}
export function clues(code: string, guess: string) {
  return Array.from(guess, (digit, i) =>
    code[i] === digit
      ? 'locked'
      : code.includes(digit)
        ? 'misplaced'
        : 'absent',
  );
}
// Return an independently computed result, never a score supplied by a client.
// Times are in tenths of a second. A short grace period covers network transit.
export function verifyPlay(
  game: DailyGame,
  day: number,
  elapsed: number,
  proof: unknown,
): number | null {
  if (elapsed < 1000 || elapsed > 1_800_000) return null;
  if (game === 'sum') {
    if (
      elapsed < 59800 ||
      elapsed > 65000 ||
      !Array.isArray(proof) ||
      proof.length < 1 ||
      proof.length > 150
    )
      return null;
    return proof.every((v, i) => v === sprint(day, i).answer)
      ? proof.length
      : null;
  }
  if (game === 'signal') {
    if (
      typeof proof !== 'string' ||
      !validGuess(proof) ||
      proof !== lockCode(day)
    )
      return null;
  } else {
    if (!Array.isArray(proof) || proof.length !== 16) return null;
    const board = relayBoard(day);
    if (
      !board.tiles.every((v, i) =>
        [v, rotate(v), rotate(rotate(v)), rotate(rotate(rotate(v)))].includes(
          proof[i],
        ),
      ) ||
      !solved(proof, board.start, board.end)
    )
      return null;
  }
  return Math.ceil(elapsed / 100);
}
export function scoreText(game: DailyGame, score: number) {
  return game === 'sum' ? score + ' correct' : (score / 10).toFixed(1) + ' s';
}
