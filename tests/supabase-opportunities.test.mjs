import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { database, asRole, publicSnapshot, review, prepared, upsert } from './supabase-support.mjs';
import { opportunityMigrationSql } from '../scripts/opportunities/database-schema.ts';
import { databaseImportSql, reconcileRecords } from '../scripts/opportunities/database-import.ts';
import { loadSupabaseOpportunityRepository } from '../lib/opportunities/supabase.ts';
import { resolveOpportunitySource } from '../lib/opportunities/source-config.ts';
import { OPPORTUNITY_TYPES } from '../lib/opportunities/schema.ts';
import { assertPublicRecord } from '../lib/opportunities/record-contract.ts';
import { companyOpportunitiesFor, industryOpportunitiesFor } from '../lib/opportunities/discovery.ts';
import { careerOpportunitiesFor } from '../lib/relationships.ts';
import { careersV2 } from '../data/careers.ts';
import { withOpportunityRequest, requestOpportunitySnapshot } from '../lib/opportunities/request-context.ts';
import { applyOpportunityResponsePolicy } from '../lib/opportunities/response-policy.ts';

const config = { url: 'https://example.supabase.co', publishableKey: 'sb_publishable_test_fixture_only' };

test('preview hosts are noindex independent of build settings, without changing production indexing or assets', () => {
  for(const supabase of [true,false]) {
    const response=()=>new Response('rendered HTML',{headers:{'content-type':'text/html'}});
    const preview=applyOpportunityResponsePolicy(response(),'https://version-stemtrack.example.workers.dev/',supabase);
    assert.equal(preview.headers.get('x-robots-tag'),'noindex');
    const production=applyOpportunityResponsePolicy(response(),'https://stemtrack.org/',supabase);
    assert.equal(production.headers.get('x-robots-tag'),null);
    assert.equal(production.headers.get('cache-control'),supabase?'private, no-store':null);
  }
  const asset=new Response('asset',{headers:{'content-type':'text/javascript','cache-control':'public, max-age=31536000'}});
  assert.equal(applyOpportunityResponsePolicy(asset,'https://stemtrack.org/file.js',true),asset);
});

test('metadata and rendering share exactly one snapshot per request without leaking across concurrent requests', async () => {
  let reads=0;
  const load=async()=>{reads++;return {request:reads};};
  const requests=await Promise.all([1,2].map(()=>withOpportunityRequest(async()=>{
    const a=await requestOpportunitySnapshot(load);
    const b=await requestOpportunitySnapshot(load);
    assert.equal(a,b); return a;
  })));
  assert.equal(reads,2); assert.notEqual(requests[0],requests[1]);
});

test('migration is reproducible and exact review/public data survives PostgreSQL roundtrip and repeated seed', async () => {
  assert.equal(await readFile(new URL('../supabase/migrations/20260915000000_opportunities_v1.sql', import.meta.url), 'utf8'), opportunityMigrationSql());
  const db = await database();
  try {
    await db.exec(databaseImportSql(review));
    const stored = (await db.query('select record from private.opportunity_reviews order by position')).rows.map(r => r.record);
    assert.equal(reconcileRecords(review, stored).count, 31);
    await db.exec(await readFile(new URL('../supabase/tests/opportunities_security.sql', import.meta.url), 'utf8'));
    const snapshot = await publicSnapshot(db);
    assert.equal(reconcileRecords(prepared.publicRecords, snapshot).count, 30);
    const staticRecords = JSON.parse(await readFile(new URL('../data/generated/public-opportunities.json', import.meta.url), 'utf8')).records;
    assert.deepEqual(snapshot, staticRecords);
    assert(!JSON.stringify(snapshot).includes('sourceIdentityKey'));
    assert(!snapshot.some(row => row.id === review.find(row => !row.publish).id));
  } finally { await db.close(); }
});

test('anon and authenticated can read public rows/RPC but cannot read private data or mutate either table', async () => {
  const db = await database();
  try {
    for (const role of ['anon','authenticated']) await asRole(db, role, async () => {
      assert.equal((await db.query('select * from public.opportunities')).rows.length, 30);
      assert.equal((await db.query('select public.stemtrack_public_opportunities() as records')).rows[0].records.length, 30);
      for (const sql of [
        'select * from private.opportunity_reviews',
        "select private.can_publish('{}'::jsonb)",
        "insert into public.opportunities(payload,position) values ('{}',0)",
        'update public.opportunities set position=99', 'delete from public.opportunities', 'truncate public.opportunities',
        "insert into private.opportunity_reviews(record,position) values ('{}',0)",
        'update private.opportunity_reviews set position=99', 'delete from private.opportunity_reviews',
      ]) await assert.rejects(db.exec(sql), /permission denied/);
    });
    // Prove row security independently from table grants: a SELECT-only audit role with no policy sees nothing.
    await db.exec('create role no_policy; grant usage on schema public to no_policy; grant select on public.opportunities to no_policy;');
    await asRole(db, 'no_policy', async () => assert.equal((await db.query('select * from public.opportunities')).rows.length, 0));
    assert.equal((await publicSnapshot(db)).length, 30);
  } finally { await db.close(); }
});

test('publication changes remove projections atomically; invalid/extra/private fields and identity collisions are rejected', async () => {
  const db = await database();
  try {
    const original = review[0];
    for (const patch of [{publish:false}, {reviewStatus:'Hold',publish:false}, {verified:false,publish:false}, {contentPolicyStatus:'Needs review',publish:false}]) {
      await upsert(db, {...original, ...patch});
      assert(!(await publicSnapshot(db)).some(row => row.id === original.id));
      await upsert(db, original);
    }
    for (const patch of [{internalNotes:'PRIVATE_SENTINEL'}, {publicProjection:false}, {verified:false}, {title:null}, {opportunityType:'Invented'}, {deadline:'2026-02-31'}, {locationDetails:[{country:'UK',region:'UK',internalNotes:'PRIVATE'}]}]) {
      await assert.rejects(db.query('update private.opportunity_reviews set public_record = public_record || $1::jsonb where id=$2', [patch,original.id]), /constraint|differ/);
    }
    await assert.rejects(upsert(db, {...review[1], sourceIdentityKey:original.sourceIdentityKey}), /unique/);
    await assert.rejects(upsert(db, {...review[1], slug:original.slug}), /unique/);
    assert.equal((await publicSnapshot(db)).length,30);
  } finally { await db.close(); }
});

test('database supports every controlled opportunity type, including currently empty types and doctoral stage', async () => {
  const db = await database();
  try {
    for (const opportunityType of OPPORTUNITY_TYPES) {
      await upsert(db, {...review[0], opportunityType, educationStages:['PhD / Doctoral']});
      const row = (await publicSnapshot(db)).find(r => r.id===review[0].id);
      assert.equal(row.opportunityType, opportunityType);
      assert.deepEqual(row.educationStages,['PhD / Doctoral']);
    }
  } finally { await db.close(); }
});

test('Supabase HTTP adapter contract and relationship results match the static source', async () => {
  const db=await database();
  try {
    const snapshot=await publicSnapshot(db);
    const repo=await loadSupabaseOpportunityRepository(config,async (url,options)=>{
      assert.equal(new URL(url).pathname,'/rest/v1/rpc/stemtrack_public_opportunities');
      assert.equal(options.headers.apikey,config.publishableKey);
      assert(!options.headers.Authorization);
      assert.equal(options.cache,'no-store'); assert.equal(options.redirect,'manual');
      return Response.json(snapshot);
    });
    assert.deepEqual(repo.listPublic(),prepared.publicRecords);
    for (const row of snapshot) {assert.deepEqual(repo.findPublicById(row.id),row); assert.deepEqual(repo.findPublicBySlug(row.slug),row);}
    assert.equal(repo.findPublicById('stale'),undefined);
    assert.equal(repo.findPublicById(review.find(r=>!r.publish).id),undefined);
    for(const company of ['asml','medtronic','siemens-energy','airbus','microsoft']) assert.deepEqual(companyOpportunitiesFor(company,repo.listPublic()),companyOpportunitiesFor(company,prepared.publicRecords));
    for(const id of ['materials-scientist','battery-scientist','semiconductor-process-engineer','data-scientist','technology-consultant']) {
      const career=careersV2.find(r=>r.id===id);
      assert.deepEqual(careerOpportunitiesFor(career,repo.listPublic()),careerOpportunitiesFor(career,prepared.publicRecords));
    }
    for(const industry of ['Advanced Materials','Semiconductors','Healthcare / MedTech','Technology']) assert.deepEqual(industryOpportunitiesFor(industry,repo.listPublic()),industryOpportunitiesFor(industry,prepared.publicRecords));
  } finally {await db.close();}
});

test('network/config/corruption errors fail closed unless static fallback is explicitly chosen; logs redact details', async () => {
  const log=[]; const record=prepared.publicRecords[0];
  for (const response of [Response.json({internalNotes:'private'}),Response.json([{...record,internalNotes:'private'}]),Response.json([record,record]),Response.json([{...record,recordKind:'private-review'}]),new Response('secret', {status:500}),new Response(null,{status:302,headers:{Location:'https://untrusted.example'}})]) {
    await assert.rejects(loadSupabaseOpportunityRepository(config,async()=>response));
  }
  for (const publishableKey of ['sb_secret_DO_NOT_LOG','eyJlegacy','']) await assert.rejects(loadSupabaseOpportunityRepository({...config,publishableKey}));
  assert.throws(()=>assertPublicRecord({...record,deadline:'2026-02-31'}));
  const env={STEMTRACK_OPPORTUNITY_SOURCE:'supabase',SUPABASE_URL:config.url,SUPABASE_PUBLISHABLE_KEY:config.publishableKey};
  const unavailable=async()=>{throw new Error('CREDENTIAL_SENTINEL');};
  await assert.rejects(resolveOpportunitySource(env,prepared.publicRecords,unavailable,v=>log.push(v)),/temporarily unavailable/);
  const fallback=await resolveOpportunitySource({...env,STEMTRACK_OPPORTUNITY_FAILURE_POLICY:'static'},prepared.publicRecords,unavailable,v=>log.push(v));
  assert.equal(fallback.listPublic().length,30);
  assert(!JSON.stringify(log).includes('CREDENTIAL_SENTINEL'));
  assert.equal((await resolveOpportunitySource({},prepared.publicRecords,unavailable)).listPublic().length,30);
  await assert.rejects(resolveOpportunitySource({...env,SUPABASE_URL:''},[],unavailable,()=>{}));
  // Legitimate empty database is not an outage or an excuse to resurrect static rows.
  assert.deepEqual((await resolveOpportunitySource(env,prepared.publicRecords,async()=>Response.json([]))).listPublic(),[]);
});

test('public catalogue recovers from one transient gateway or network error within its original budget', async () => {
  for (const fail of [() => new Response(null, {status: 503}), () => { throw new TypeError('fetch failed'); }]) {
    const signals = [];
    const data = await loadSupabaseOpportunityRepository(config, async (_, options) => {
      signals.push(options.signal);
      if (signals.length === 1) return fail();
      return Response.json(prepared.publicRecords);
    });
    assert.equal(data.listPublic().length, 30);
    assert.equal(signals.length, 2);
    assert.equal(signals[0], signals[1]);
  }
  let reads = 0;
  await assert.rejects(loadSupabaseOpportunityRepository(config, async () => {
    reads++;
    return new Response(null, {status: 401});
  }), /HTTP 401/);
  assert.equal(reads, 1);
});
