export type Progress = { day: number; streak: number };
export const utcDay = (time = Date.now()) => Math.floor(time / 86400000);
export function complete(previous: Progress | null, day: number): Progress {
  if (previous?.day === day) return previous;
  return { day, streak: previous?.day === day - 1 ? previous.streak + 1 : 1 };
}
export type RecordDay = Progress & {
  seconds?: number;
  score?: number;
  played?: number[];
};
/** Stored records are user-editable: reject anything a real round could not produce. */
export function validRecord(d: unknown, today: number): RecordDay | null {
  if (typeof d !== 'object' || d === null) return null;
  const { day, streak, seconds, score, played } = d as Record<string, unknown>;
  const count = (n: unknown): n is number =>
    typeof n === 'number' && Number.isFinite(n) && n >= 0;
  if (
    !Number.isSafeInteger(day) ||
    !Number.isSafeInteger(streak) ||
    (day as number) > today ||
    (day as number) < firstDay ||
    (streak as number) < 1
  )
    return null;
  return {
    day: day as number,
    streak: Math.min(streak as number, (day as number) - firstDay + 1),
    ...(count(seconds) ? { seconds } : {}),
    ...(count(score) ? { score } : {}),
    ...(Array.isArray(played)
      ? { played: played.filter((n) => Number.isSafeInteger(n) && n <= today) }
      : {}),
  };
}
// 1 January 2025 (UTC), before the Arcade existed.
const firstDay = 20089;
