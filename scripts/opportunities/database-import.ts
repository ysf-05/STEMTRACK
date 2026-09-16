import { createHash } from 'node:crypto';
import type { PrivateReviewOpportunity } from '../../data/types.ts';
import { isPublishableOpportunity, toPublicOpportunity, REVIEW_STATUSES, CONTENT_POLICY_STATUSES } from '../../lib/opportunities/schema.ts';
import { assertPublicRecord, assertPublicSnapshot, publicKeys } from '../../lib/opportunities/record-contract.ts';
import { companies } from '../../data/companies.ts';

export const stableJson = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k,v]) => `${JSON.stringify(k)}:${stableJson(v)}`).join(',')}}`;
  return JSON.stringify(value);
};
export const digest = (value: unknown) => createHash('sha256').update(stableJson(value)).digest('hex');

export function prepareDatabaseImport(records: PrivateReviewOpportunity[]) {
  const seen = { id: new Set<string>(), slug: new Set<string>(), sourceIdentityKey: new Set<string>() };
  const rows = records.map((record, position) => {
    if (record.recordKind !== 'private-review') throw new Error('Expected review records');
    const core = Object.fromEntries(Object.entries(record).filter(([key]) => (publicKeys as readonly string[]).includes(key)));
    // Validate factual shape even for held records, without granting them publication.
    assertPublicRecord({...core, recordKind:'public', publicProjection:true, verified:true, isDemo:false, applicationUrl:record.applicationUrl ?? record.sourceUrl});
    if (record.companyId && !companies.some(company => company.id === record.companyId)) throw new Error('Unknown employer identity');
    if (!REVIEW_STATUSES.includes(record.reviewStatus) || !CONTENT_POLICY_STATUSES.includes(record.contentPolicyStatus) || typeof record.publish !== 'boolean' || typeof record.verified !== 'boolean' || typeof record.isDemo !== 'boolean') throw new Error('Invalid review state');
    if (!['source-job-id','fallback-fingerprint'].includes(record.sourceIdentityStrategy) || !record.sourcePlatform) throw new Error('Invalid source identity');
    const stamps = [record.firstSeenAt,record.lastSeenAt,record.lastImportedAt,...(record.reviewedAt ? [record.reviewedAt] : [])].map(Date.parse);
    if (stamps.some(stamp=>!Number.isFinite(stamp)) || stamps[0]>stamps[1] || stamps[0]>stamps[2]) throw new Error('Invalid workflow timestamps');
    if (!Array.isArray(record.contentFlags) || !record.contentFlags.every(v=>typeof v==='string') || !Array.isArray(record.contentFlagCodes) || !record.contentFlagCodes.every(v=>['mixed_excluded_business_area','requires_manual_policy_review','ambiguous_role_scope','sponsorship_unclear'].includes(v))) throw new Error('Invalid content flags');
    for (const key of ['id','slug','sourceIdentityKey'] as const) {
      if (!record[key] || seen[key].has(record[key])) throw new Error(`Missing or duplicate ${key}`);
      seen[key].add(record[key]);
    }
    if (record.publish && !isPublishableOpportunity(record)) throw new Error('Contradictory publication decision');
    const public_record = toPublicOpportunity(record) ?? null;
    return { record, public_record, position };
  });
  const publicRecords = rows.flatMap(row => row.public_record ? [row.public_record] : []);
  assertPublicSnapshot(publicRecords);
  return { rows, publicRecords, report: {
    total: rows.length, public: publicRecords.length, held: rows.length - publicRecords.length,
    ids: records.map(r => r.id), publicIds: publicRecords.map(r => r.id),
    reviewSha256: digest(records), publicSha256: digest(publicRecords),
  } };
}

/** Repeatable upsert, never deletes missing records. Aborts if target IDs do not reconcile. */
export function databaseImportSql(records: PrivateReviewOpportunity[]) {
  const prepared = prepareDatabaseImport(records);
  const literal = (v: unknown) => `'${JSON.stringify(v).replaceAll("'", "''")}'::jsonb`;
  return `-- Sensitive review material: keep this generated artifact private.\n-- Run only after recording/approving the staging target and backing it up.\nbegin;\nset local standard_conforming_strings = on;\n` + prepared.rows.map(row =>
    `insert into private.opportunity_reviews(record, public_record, position) values (${literal(row.record)}, ${row.public_record ? literal(row.public_record) : 'null'}, ${row.position}) on conflict(id) do update set record = excluded.record, public_record = excluded.public_record, position = excluded.position;`
  ).join('\n') + `\ndo $$ begin\nif (select jsonb_agg(id order by id) from private.opportunity_reviews) is distinct from ${literal([...prepared.report.ids].sort())} then raise exception 'Target ID reconciliation failed'; end if;\nif (select count(*) from public.opportunities) <> ${prepared.report.public} then raise exception 'Target public count mismatch'; end if;\nend $$;\ncommit;\n`;
}

export function reconcileRecords(source: unknown[], target: unknown[]) {
  if (stableJson(source) !== stableJson(target)) throw new Error('Field-level/source-order parity failed');
  return { count: source.length, sha256: digest(target), result: 'PASS' };
}
