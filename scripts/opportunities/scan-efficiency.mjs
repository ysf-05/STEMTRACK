// Feed membership is authoritative only on complete scans. Candidate selection
// controls the cost of detail work, never the denominator for disappearance.
import { digest } from './database-import.ts';

const retryAfter = 48 * 3600_000;

export function detailDue(posting, previous, monitored, at) {
  if (
    monitored.has(posting.id) ||
    !previous?.rejectedAt ||
    previous.missingSince
  )
    return true;
  const age = Date.parse(at) - Date.parse(previous.rejectedAt);
  return !(
    age >= 0 &&
    age < retryAfter &&
    previous.revision === digest(JSON.parse(JSON.stringify(posting)))
  );
}

// Unpublished deterministic rejections alone may cool down. An application
// outage, a missing file, a changed title or an active listing always retries.
export function deferRejection(reason) {
  return /^(?:technical duties review|commercial role review|experienced role|degree evidence needs review|unspecified study level|programme review|translation review|school or mixed route review|below undergraduate degree level|qualification review|future intake or talent pool|past intake review|finance-role|finance-employer|finance-duties|excluded activity)$/.test(
    reason,
  );
}

// This skips a redundant application-page probe only. Feed membership,
// changes, expiry and direct confirmation of absences still run every day.
export function deferApplicationCheck({
  provider,
  original,
  prior,
  row,
  previousCheck,
  hash,
  checkedAt,
}) {
  const record = original?.record;
  if (
    !['greenhouse', 'lever', 'ashby'].includes(provider) ||
    !record ||
    original.availability !== 'active' ||
    previousCheck ||
    !record.publish ||
    !record.verified ||
    record.reviewStatus !== 'Approved' ||
    record.contentPolicyStatus !== 'Clear' ||
    !record.sourceJobId ||
    record.sourceJobId !== row.posting.id ||
    original.posting_id !== record.sourceJobId ||
    prior?.status !== 'active' ||
    prior.missingSince ||
    prior.needsClosureCheck ||
    row.status !== 'active' ||
    row.missingSince ||
    row.needsClosureCheck ||
    !hash ||
    hash !== prior.detailDigest ||
    !row.revision ||
    prior.revision !== row.revision ||
    record.sourceUrl !== row.posting.sourceUrl
  )
    return false;
  const now = Date.parse(checkedAt);
  const day = 86_400_000;
  const verified = Date.parse(record.lastSeenAt);
  const since = Date.parse(record.firstSeenAt);
  if (
    !(since <= verified && verified <= now) ||
    new Date(verified).toISOString().slice(0, 10) !== record.lastVerified
  )
    return false;
  if (record.deadline || record.deadlineType !== 'Not stated') {
    const deadline = Date.parse(record.deadline);
    if (!(deadline > now + 7 * day)) return false;
  }
  // Stagger the next direct check. Young listings get 3–4 days, older
  // listings 2–3. An outage cannot reset this clock.
  const stagger = parseInt(digest(record.id).slice(0, 2), 16) % 2;
  const days = (now - since < 14 * day ? 3 : 2) + stagger;
  return now - verified < (days - 0.25) * day;
}

export function scanQuality({ full, planned, reached, errors }) {
  if (!planned || errors.length !== planned - reached) return 'failed';
  if (!errors.length) return 'complete';
  if (
    full &&
    reached * 100 >= 95 * planned &&
    errors.every(
      ({ reason }) => reason === 'Possible mass removal. Review source health.',
    )
  )
    return 'guarded';
  return 'failed';
}

// Operator safety margins, not estimates of the provider's IO credits.
// temp_bytes is database-wide, cumulative since the last statistics reset.
export function spillDelta(start, sample) {
  if (
    !start ||
    !sample ||
    start.reset !== sample.reset ||
    !Number.isSafeInteger(start.temp) ||
    !Number.isSafeInteger(sample.temp) ||
    sample.temp < start.temp
  )
    return null;
  return sample.temp - start.temp;
}
export function intakePressure(start, sample, bytes) {
  if (bytes >= 20_000_000) return 'result volume';
  if (start?.size >= 350_000_000) return 'database size';
  if ((spillDelta(start, sample) ?? 0) >= 64_000_000) return 'temporary writes';
  return null;
}
