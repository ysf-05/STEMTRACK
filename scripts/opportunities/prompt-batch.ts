import { createHash } from 'node:crypto';
import type { PrivateReviewOpportunity, PublicOpportunity } from '../../data/types.ts';
import { companies } from '../../data/companies.ts';
import { prepareDatabaseImport, stableJson, digest } from './database-import.ts';

export const opportunityProjects = {
  production: 'udyoobilapdbbtyvptjs',
  staging: 'fnadzysokkdvolnrnzbo',
} as const;
const DAY = 86_400_000;
export interface SnapshotRow {
  record: PrivateReviewOpportunity;
  public_record: PublicOpportunity | null;
  position: number;
}
export interface OpportunitySnapshot {
  projectId: string;
  capturedAt: string;
  rows: SnapshotRow[];
}
export interface CandidateEvidence {
  checkedAt: string;
  officialEmployerUrl: string;
  employerSourceRelationship: string;
  sourceUrl: string;
  applicationUrl: string;
  sourceContentSha256: string;
  applicationsOpen: boolean;
  earlyCareerFit: string;
  stemFit: string;
  policyClear: boolean;
  policyReason: string;
  factsChecked: string;
}
export interface OpportunityBatch {
  batchId: string;
  candidates: { record: PrivateReviewOpportunity; evidence: CandidateEvidence }[];
}

function publicUrl(value: string) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !url.hostname.includes('.') || /(^|\.)(localhost|local|internal|test|example|invalid)$/.test(url.hostname) ||
      /^[\d.]+$/.test(url.hostname) || url.hostname.includes(':')) throw new Error('Expected a public HTTPS source');
  return url;
}
function canonicalUrl(value: string) {
  const url = publicUrl(value);
  url.hash = '';
  const trackingKeys = [...url.searchParams.keys()].filter(key => /^(utm_|gclid$|fbclid$)/i.test(key));
  for (const key of trackingKeys) url.searchParams.delete(key);
  url.searchParams.sort();
  return url.href.replace(/\/$/, '');
}
function fresh(value: string, now: number) {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp) || timestamp > now || now - timestamp > DAY) throw new Error('Evidence/snapshot must be observed within the last 24 hours');
  return timestamp;
}
function required(value: unknown, name: string) {
  if (typeof value !== 'string' || value.trim().length < 12) throw new Error(`Missing substantive ${name}`);
}
function sourceIdentity(record: PrivateReviewOpportunity) {
  const normalize = (s: string) => s.trim().toLowerCase();
  const key = record.sourceJobId
    ? [record.companyId!, record.sourcePlatform, record.sourceJobId].map(normalize).join('|')
    : [record.companyId!, record.title, record.locationDisplayText ?? '', record.applicationUrl!].map(normalize).join('|');
  const hash = createHash('sha256').update(key).digest('hex');
  if (record.sourceIdentityKey !== key || record.id !== `opp-${hash.slice(0, 16)}` ||
      !record.slug.endsWith(`-${hash.slice(0, 8)}`) || record.sourceIdentityStrategy !== (record.sourceJobId ? 'source-job-id' : 'fallback-fingerprint')) {
    throw new Error('Use the existing importer to generate canonical identity');
  }
}
function samePublicUrl(a: string | undefined, b: string | undefined) {
  if (!a || !b) return false;
  try { return canonicalUrl(a) === canonicalUrl(b); }
  catch { return false; }
}
function duplicate(a: PrivateReviewOpportunity, b: PrivateReviewOpportunity) {
  return a.id === b.id || a.slug === b.slug || a.sourceIdentityKey === b.sourceIdentityKey ||
    samePublicUrl(a.sourceUrl, b.sourceUrl) ||
    samePublicUrl(a.applicationUrl, b.applicationUrl) ||
    (a.companyId === b.companyId && (
      (Boolean(a.sourceJobId) && a.sourceJobId?.toLowerCase() === b.sourceJobId?.toLowerCase()) ||
      (a.title.trim().toLowerCase() === b.title.trim().toLowerCase() &&
        (a.locationDisplayText ?? '').trim().toLowerCase() === (b.locationDisplayText ?? '').trim().toLowerCase())
    ));
}

/** Agent-reviewed evidence is required; this validator does NOT establish that a web claim is true. */
export function prepareOpportunityBatch(snapshot: OpportunitySnapshot, batch: OpportunityBatch, now = new Date()) {
  if (!Object.values(opportunityProjects).includes(snapshot.projectId as typeof opportunityProjects.production)) throw new Error('Unknown target project');
  const clock = now.getTime();
  fresh(snapshot.capturedAt, clock);
  if (!/^[a-z0-9][a-z0-9-]{5,79}$/.test(batch.batchId)) throw new Error('Invalid batch ID');
  if (!Array.isArray(batch.candidates) || batch.candidates.length > 20) throw new Error('Use batches of at most 20 candidates');
  const baseline = prepareDatabaseImport(snapshot.rows.map(row => row.record));
  snapshot.rows.forEach((row, i) => {
    if (!Number.isSafeInteger(row.position) || row.position < 0 || stableJson(row.public_record) !== stableJson(baseline.rows[i].public_record)) throw new Error('Invalid or inconsistent database snapshot');
  });
  const accepted: SnapshotRow[] = [];
  const skipped: { id: string; reason: string }[] = [];
  let expiresAt = Date.parse(snapshot.capturedAt) + DAY;
  const startPosition = Math.max(-1, ...snapshot.rows.map(row => row.position)) + 1;
  for (const candidate of batch.candidates) {
    try {
      const { record, evidence } = candidate;
      const prepared = prepareDatabaseImport([record]);
      if (!record.companyId || !companies.some(company => company.id === record.companyId && company.name === record.companyName)) throw new Error('Employer ID and name must match the existing directory');
      sourceIdentity(record);
      if (!prepared.publicRecords.length || record.contentFlags.length || record.contentFlagCodes.length || record.featured) throw new Error('Only clear, unflagged, non-featured approved records may be added');
      if (!record.locationDetails?.length || !record.locationDisplayText?.trim()) throw new Error('Concrete source locations required');
      if (record.deadline && record.deadline <= now.toISOString().slice(0, 10)) throw new Error('Deadline passed or closes today; skip conservatively');
      const observed = fresh(evidence.checkedAt, clock);
      if (record.lastVerified !== new Date(observed).toISOString().slice(0, 10) ||
          Date.parse(record.lastSeenAt) > observed || Date.parse(record.reviewedAt ?? '') > clock || !record.reviewedAt) throw new Error('Verification dates must match the observation');
      if (evidence.applicationsOpen !== true || evidence.policyClear !== true) throw new Error('Open applications and clear listing-level policy review required');
      if (evidence.sourceUrl !== record.sourceUrl || evidence.applicationUrl !== record.applicationUrl) throw new Error('Evidence must refer to this exact listing and apply URL');
      publicUrl(evidence.officialEmployerUrl); publicUrl(record.sourceUrl); publicUrl(record.applicationUrl!);
      if (!/^[a-f0-9]{64}$/.test(evidence.sourceContentSha256)) throw new Error('Keep a SHA-256 of the observed source text');
      for (const key of ['employerSourceRelationship', 'earlyCareerFit', 'stemFit', 'policyReason', 'factsChecked'] as const) required(evidence[key], key);
      if ([...snapshot.rows, ...accepted].some(row => duplicate(record, row.record))) throw new Error('Duplicate or existing record; never overwrite/re-publish through the add workflow');
      const audited = { ...record, internalNotes: `${record.internalNotes ?? ''}\nAgent batch ${batch.batchId}: ${JSON.stringify(evidence)}`.trim() };
      const auditedRow = prepareDatabaseImport([audited]).rows[0];
      accepted.push({ ...auditedRow, position: startPosition + accepted.length });
      expiresAt = Math.min(expiresAt, observed + DAY);
    } catch (error) {
      skipped.push({ id: candidate?.record?.id ?? 'unknown', reason: error instanceof Error ? error.message : 'Invalid candidate' });
    }
  }
  const report = {
    batchId: batch.batchId, projectId: snapshot.projectId, preparedAt: now.toISOString(),
    expiresAt: new Date(expiresAt).toISOString(), baselineSha256: digest(snapshot.rows),
    accepted: accepted.map(row => ({ id: row.record.id, title: row.record.title, slug: row.record.slug, sourceUrl: row.record.sourceUrl })),
    skipped, existingRecordsChanged: 0,
  };
  return { baseline: snapshot.rows, accepted, report };
}

type PreparedBatch = ReturnType<typeof prepareOpportunityBatch>;
const literal = (value: unknown) => `'${JSON.stringify(value).replaceAll("'", "''")}'::jsonb`;
const ordered = (rows: SnapshotRow[]) => [...rows].sort((a, b) => a.record.id < b.record.id ? -1 : a.record.id > b.record.id ? 1 : 0);
const reviewSnapshotSql = `(select coalesce(jsonb_agg(jsonb_build_object('record',record,'public_record',public_record,'position',position) order by id), '[]'::jsonb) from private.opportunity_reviews)`;
const publicSnapshotSql = `(select coalesce(jsonb_agg(jsonb_build_object('payload',payload,'position',position) order by id), '[]'::jsonb) from public.opportunities)`;

/** Privileged operator only. Default is a full transactional rehearsal ending in ROLLBACK. No grants/schema changes. */
export function opportunityBatchSql(prepared: PreparedBatch, commit = false) {
  if (!prepared.accepted.length) throw new Error('No accepted additions; no SQL generated');
  const finalRows = ordered([...prepared.baseline, ...prepared.accepted]);
  const publicRows = finalRows.filter(row => row.public_record).map(row => ({payload: row.public_record, position: row.position}));
  // Utility statements such as DO are stored verbatim by pg_stat_statements.
  // Keep all catalogue values in normalisable SELECT/INSERT statements. Only
  // a tiny boolean crosses into the static guard, scoped to this transaction.
  // Do not put review data, URLs, timestamps or batch IDs inside the block.
  const requireMatch = (expression: string, message: string) =>
    `select pg_catalog.set_config('stemtrack.batch_ok', (${expression})::text, true);
do $guard$
begin
  if pg_catalog.current_setting('stemtrack.batch_ok', true) is distinct from 'true' then
    raise exception '${message}';
  end if;
end
$guard$;`;
  const inserts = prepared.accepted.map(row =>
    `insert into private.opportunity_reviews(record,public_record,position) values (${literal(row.record)},${literal(row.public_record)},${row.position});`
  ).join('\n');
  const expiry = new Date(prepared.report.expiresAt).toISOString();
  return `-- TARGET_PROJECT_ID: ${prepared.report.projectId}
-- BATCH: ${prepared.report.batchId}; ${commit ? 'PUBLISH' : 'REHEARSAL ONLY'}
-- Confirm the connector project_id matches TARGET_PROJECT_ID before executing.
begin;
set local standard_conforming_strings = on;
set local lock_timeout = '3s';
set local statement_timeout = '15s';
lock table private.opportunity_reviews, public.opportunities in share row exclusive mode;
${requireMatch(`clock_timestamp() <= '${expiry}'::timestamptz`, 'Batch evidence expired; recheck sources')}
${requireMatch(`${reviewSnapshotSql} is not distinct from ${literal(ordered(prepared.baseline))}`, 'Database changed; export and prepare again')}
${inserts}
${requireMatch(`${reviewSnapshotSql} is not distinct from ${literal(finalRows)}`, 'Review parity failed')}
${requireMatch(`${publicSnapshotSql} is not distinct from ${literal(publicRows)}`, 'Public parity failed')}
${commit ? 'commit' : 'rollback'};
`;
}
