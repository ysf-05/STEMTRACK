import type { Opportunity } from '../../data/types.ts';

export function opportunityDate(
  item: Pick<Opportunity, 'sourcePostedDate' | 'dateAdded'>,
) {
  return item.sourcePostedDate ?? item.dateAdded;
}

export function opportunityRecency(
  item: Pick<Opportunity, 'sourcePostedDate' | 'dateAdded'>,
  now: Date,
) {
  const posted = item.sourcePostedDate;
  const date = opportunityDate(item);
  const start = Date.parse(now.toISOString().slice(0, 10));
  const days = Math.floor((start - Date.parse(date.slice(0, 10))) / 86400000);
  if (!Number.isFinite(days) || days < 0) return null;
  const recent =
    days === 0
      ? 'today'
      : days === 1
        ? 'yesterday'
        : days < 14
          ? days + ' days ago'
          : days < 30
            ? Math.floor(days / 7) + ' weeks ago'
            : Math.floor(days / 30) +
              (days < 60 ? ' month ago' : ' months ago');
  return { date, label: (posted ? 'Posted ' : 'Added ') + recent };
}
