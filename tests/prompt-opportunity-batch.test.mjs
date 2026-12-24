import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { database, prepared as seed, review } from './supabase-support.mjs';
import { prepareOpportunityBatch, opportunityBatchSql, opportunityProjects } from '../scripts/opportunities/prompt-batch.ts';

const now = new Date();
const stamp = now.toISOString();
const day = stamp.slice(0, 10);
const snapshot = () => ({projectId:opportunityProjects.production,capturedAt:stamp,rows:structuredClone(seed.rows)});
function candidate(number = 1) {
  const record = structuredClone(review.find(r=>r.publish));
  record.title = `TEST ONLY Engineering internship ${number}`;
  record.sourceJobId = `test-only-${number}`;
  record.sourceIdentityKey = `${record.companyId}|${record.sourcePlatform.toLowerCase()}|${record.sourceJobId}`;
  const hash = createHash('sha256').update(record.sourceIdentityKey).digest('hex');
  record.id = `opp-${hash.slice(0,16)}`;
  record.slug = `test-only-${hash.slice(0,8)}`;
  record.sourceIdentityStrategy = 'source-job-id';
  record.sourceUrl = `https://careers.matthey.com/test-only/${number}`;
  record.applicationUrl = record.sourceUrl + '/apply';
  record.lastVerified = day; record.dateAdded = day;
  record.firstSeenAt = stamp; record.lastSeenAt = stamp; record.lastImportedAt = stamp; record.reviewedAt = stamp;
  record.deadlineType = 'Not stated'; delete record.deadline;
  record.featured = false; record.contentFlags = []; record.contentFlagCodes = [];
  const evidence = {checkedAt:stamp,officialEmployerUrl:'https://matthey.com/careers',
    employerSourceRelationship:'TEST ONLY: employer links to this careers board.',sourceUrl:record.sourceUrl,applicationUrl:record.applicationUrl,
    sourceContentSha256:'a'.repeat(64),applicationsOpen:true,earlyCareerFit:'TEST ONLY: internship requires current students.',
    stemFit:'TEST ONLY: research and engineering responsibilities.',policyClear:true,policyReason:'TEST ONLY: listing-level review found no exclusions.',
    factsChecked:'TEST ONLY: title, employer, location, requirements and application route checked.'};
  return {record,evidence};
}
const batch = (candidates = [candidate()]) => ({batchId:'test-only-opportunity-batch',candidates});

test('prepares additions, preserves baseline, and puts evidence only in private notes', () => {
  const before = snapshot();
  const result = prepareOpportunityBatch(before,batch(),now);
  assert.equal(result.accepted.length,1);
  assert.equal(result.accepted[0].position,31);
  assert.equal(result.report.existingRecordsChanged,0);
  assert.deepEqual(before,snapshot());
  assert.match(result.accepted[0].record.internalNotes,/Agent batch/);
  assert(!JSON.stringify(result.accepted[0].public_record).includes('sourceContentSha256'));
});

for (const [name, change] of [
  ['unverified source', c=>{c.record.verified=false;}],
  ['closed listing', c=>{c.evidence.applicationsOpen=false;}],
  ['non-boolean approval', c=>{c.evidence.applicationsOpen='false';}],
  ['ambiguous policy', c=>{c.evidence.policyClear=false;}],
  ['flagged listing', c=>{c.record.contentFlagCodes=['requires_manual_policy_review'];}],
  ['expired evidence', c=>{c.evidence.checkedAt=new Date(now.getTime()-86400001).toISOString();}],
  ['future evidence', c=>{c.evidence.checkedAt=new Date(now.getTime()+1000).toISOString();}],
  ['missing reasoning', c=>{c.evidence.stemFit='yes';}],
  ['wrong listing evidence', c=>{c.evidence.sourceUrl+='?different=1';}],
  ['wrong employer name', c=>{c.record.companyName='Another employer';}],
  ['bad identity', c=>{c.record.id='opp-made-up';}],
  ['past deadline', c=>{c.record.deadlineType='Fixed';c.record.deadline='2020-01-01';}],
  ['private URL', c=>{c.evidence.officialEmployerUrl='https://127.0.0.1';}],
  ['private field leakage', c=>{c.record.unexpectedSecret='must not publish';}],
]) test(`skips ${String(name)} without rejecting a separate valid candidate`,()=>{
  const bad=candidate(); change(bad);
  const result=prepareOpportunityBatch(snapshot(),batch([bad,candidate(2)]),now);
  assert.equal(result.accepted.length,1); assert.equal(result.report.skipped.length,1);
});

test('duplicate candidates, job IDs across platforms and tracked URLs never overwrite existing rows',()=>{
  const c=candidate();
  assert.equal(prepareOpportunityBatch(snapshot(),batch([c,c]),now).report.skipped.length,1);
  const sameUrl=candidate(); sameUrl.record.applicationUrl=review[0].applicationUrl+'?utm_source=test'; sameUrl.evidence.applicationUrl=sameUrl.record.applicationUrl;
  assert.equal(prepareOpportunityBatch(snapshot(),batch([sameUrl]),now).accepted.length,0);
  const sameId=candidate(); sameId.record.sourceJobId=review[0].sourceJobId;
  sameId.record.sourcePlatform='Migrated ATS';
  sameId.record.sourceIdentityKey=`${sameId.record.companyId}|migrated ats|${sameId.record.sourceJobId.toLowerCase()}`;
  const hash=createHash('sha256').update(sameId.record.sourceIdentityKey).digest('hex');
  sameId.record.id=`opp-${hash.slice(0,16)}`; sameId.record.slug=`duplicate-${hash.slice(0,8)}`;
  const result=prepareOpportunityBatch(snapshot(),batch([sameId]),now);
  assert.equal(result.accepted.length,0);
  assert.match(result.report.skipped[0].reason,/Duplicate/);
});

test('unknown targets, stale snapshots and oversized batches fail closed',()=>{
  assert.throws(()=>prepareOpportunityBatch({...snapshot(),projectId:'different-project'},batch(),now));
  assert.throws(()=>prepareOpportunityBatch({...snapshot(),capturedAt:'2020-01-01'},batch(),now));
  assert.throws(()=>prepareOpportunityBatch(snapshot(),batch(Array.from({length:21},(_,i)=>candidate(i))),now));
  assert.throws(()=>opportunityBatchSql(prepareOpportunityBatch(snapshot(),batch([]),now)));
});

test('transactional rehearsal rolls back; publish adds one; retry cannot duplicate or overwrite',async()=>{
  const db=await database();
  try {
    const c=candidate(); c.record.summary="Source text with 'quotes', \\slashes and $batch$ delimiters.";
    const p=prepareOpportunityBatch(snapshot(),batch([c]),now);
    await db.exec(opportunityBatchSql(p));
    assert.equal((await db.query('select count(*)::int as n from private.opportunity_reviews')).rows[0].n,31);
    await db.exec(opportunityBatchSql(p,true));
    assert.equal((await db.query('select count(*)::int as n from public.opportunities')).rows[0].n,31);
    assert.equal((await db.query('select count(*)::int as n from private.opportunity_reviews')).rows[0].n,32);
    await assert.rejects(db.exec(opportunityBatchSql(p,true)),/Database changed/);
    await db.exec('rollback');
    assert.equal((await db.query('select count(*)::int as n from private.opportunity_reviews')).rows[0].n,32);
  } finally {await db.close();}
});

test('concurrent edit or expired batch aborts without writing',async()=>{
  const db=await database();
  try {
    const p=prepareOpportunityBatch(snapshot(),batch(),now);
    await db.exec("update private.opportunity_reviews set position=position+1");
    await assert.rejects(db.exec(opportunityBatchSql(p,true)),/Database changed/); await db.exec('rollback');
    p.report.expiresAt='2000-01-01T00:00:00.000Z';
    await assert.rejects(db.exec(opportunityBatchSql(p,true)),/expired/); await db.exec('rollback');
    assert.equal((await db.query('select count(*)::int as n from private.opportunity_reviews')).rows[0].n,31);
  } finally {await db.close();}
});

test('batch data stays outside utility statements even for large private snapshots',()=>{
  const build = payload=>{
    const x=candidate()
    x.record.summary=payload
    const p=prepareOpportunityBatch(snapshot(),batch([x]),now)
    assert.equal(p.accepted.length,1)
    const sql=opportunityBatchSql(p,true)
    const guards=sql.match(/do \$guard\$[\s\S]*?\$guard\$;/g)
    assert.equal(guards.length,4)
    assert.ok(guards.every(block=>block.length<300 && !block.includes('SENSITIVE_SENTINEL')))
    assert.ok(!sql.includes('do $batch$'))
    assert.match(sql,/select pg_catalog.set_config\('stemtrack.batch_ok', .*?, true\);/)
    return guards
  }
  assert.deepEqual(build("SENSITIVE_SENTINEL with 'quotes', \\ and $batch$"),build('Different source text.'))
})
