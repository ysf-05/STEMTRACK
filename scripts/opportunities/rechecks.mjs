// A matching provider ID is a reason to check a listing, never evidence that it is open.
const HOUR = 3600000;

export function verificationOutcomes(existing, previous, outcomes, checkedAt) {
  const checks = {};
  const now = Date.parse(checkedAt);
  if (!Number.isFinite(now)) throw Error('Invalid check timestamp');
  for (const { record, availability } of existing) {
    const { id, sourcePlatform: platform, sourceJobId: postingId } = record;
    if (!postingId || !platform) continue;
    const saved = previous?.[id];
    const prior =
      saved?.postingId === postingId &&
      saved.platform === platform &&
      saved.lastVerified === record.lastVerified
        ? saved
        : undefined;
    const outcome = outcomes.get(postingId) ?? 'unconfirmed';
    // A later outage cannot reverse a hold, restore a closure or postpone expiry.
    if (outcome === 'verified') continue;
    if (outcome === 'scheduled' && !saved && availability === 'active') continue;
    const status =
      availability === 'closed' || outcome === 'closed'
        ? 'closed'
        : availability === 'review' || outcome === 'review'
          ? 'review'
          : 'unconfirmed';
    const entry = {
      platform,
      postingId,
      status,
      lastVerified: record.lastVerified,
    };
    if (status === 'unconfirmed') {
      entry.failedAt = prior?.failedAt ?? checkedAt;
      // Manual reruns or replaying an artifact are not independent daily checks.
      if (prior?.warningSince || now - Date.parse(entry.failedAt) >= 12 * HOUR)
        entry.warningSince = prior?.warningSince ?? checkedAt;
    }
    checks[id] = entry;
  }
  return checks;
}
