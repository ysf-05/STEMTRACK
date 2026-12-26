import type { PublicOpportunity } from '../../data/types.ts';

const week = 7 * 86400000;

// Catalogue dates have UTC day precision. The window is today and the six
// preceding UTC dates. A new import is not necessarily a newly posted vacancy.
export function thisWeek(value: string | undefined, now: Date) {
  const stamp = Date.parse(value ?? '');
  const start =
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) +
    86400000 -
    week;
  return stamp >= start && stamp <= now.getTime();
}

export function recentlyVerified(row: PublicOpportunity, now: Date) {
  return (
    row.sourceAvailability !== 'warning' && thisWeek(row.lastVerified, now)
  );
}
