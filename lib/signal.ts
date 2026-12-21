export type Signal = { cycles: number; amplitude: number; phase: number };
export type Progress = { day: number; streak: number };
export const utcDay = (time = Date.now()) => Math.floor(time / 86400000);
export const initialSignal: Signal = { cycles: 1, amplitude: 1, phase: 0 };

// A permutation of 5 × 4 × 7 targets. Every dial needs at least one move.
export function puzzle(day: number, practice = 0): Signal {
  const n = (((day * 53 + practice * 31) % 140) + 140) % 140;
  return {
    cycles: 2 + (n % 5),
    amplitude: 2 + (Math.floor(n / 5) % 4),
    phase: 45 * (1 + Math.floor(n / 20)),
  };
}
export function complete(previous: Progress | null, day: number): Progress {
  if (previous?.day === day) return previous;
  return { day, streak: previous?.day === day - 1 ? previous.streak + 1 : 1 };
}
export function wave(s: Signal) {
  return Array.from({ length: 361 }, (_, x) => {
    const y =
      70 -
      12 * s.amplitude * Math.sin(((x * s.cycles + s.phase) * Math.PI) / 180);
    return (x ? 'L' : 'M') + x + ' ' + y.toFixed(2);
  }).join('');
}
