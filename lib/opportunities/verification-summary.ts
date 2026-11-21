import type { Opportunity } from '../../data/types.ts';

export function latestListingVerification(
  items: Pick<Opportunity, 'lastVerified'>[],
  now: Date,
) {
  return items.reduce<string | undefined>((latest, item) => {
    const date = item.lastVerified;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return latest;
    const timestamp = Date.parse(date);
    if (
      !Number.isFinite(timestamp) ||
      timestamp > now.getTime() ||
      new Date(timestamp).toISOString().slice(0, 10) !== date
    )
      return latest;
    return !latest || date > latest ? date : latest;
  }, undefined);
}
