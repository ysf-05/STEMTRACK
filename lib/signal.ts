export type Progress = { day: number; streak: number };
export const utcDay = (time = Date.now()) => Math.floor(time / 86400000);
export function complete(previous: Progress | null, day: number): Progress {
  if (previous?.day === day) return previous;
  return { day, streak: previous?.day === day - 1 ? previous.streak + 1 : 1 };
}
