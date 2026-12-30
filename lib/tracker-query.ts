const trackerQueryKey = 'stemtrack:tracker-query';
export function rememberTrackerQuery(query: string) {
  try {
    sessionStorage.setItem(trackerQueryKey, query);
  } catch {
    /* Back to Tracker falls back to the unfiltered list. */
  }
}
/** The Tracker view this tab last showed, for “Back to Tracker”. */
export function lastTrackerHref() {
  try {
    const query = sessionStorage.getItem(trackerQueryKey);
    return query ? '/opportunities?' + query : '/opportunities';
  } catch {
    return '/opportunities';
  }
}
