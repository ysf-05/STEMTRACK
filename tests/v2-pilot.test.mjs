import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { opportunitiesV2 } from '../data/opportunities.ts';
import { emptyOpportunityFilters, filterOpportunities, filtersFromSearchParams } from '../lib/filters.ts';
import { locationMatches, opportunityCountries, opportunityLocationCounts } from '../lib/geography.ts';
import { inUniversityScope } from '../lib/opportunities/university.ts';
import { sanitisePreferences } from '../lib/preferences.ts';
import { approveObservation, collectSource, expireReviewed, reconcileSource, reviewClosure } from '../scripts/opportunities/source-pilot.ts';
import { assertStagingConnection, readSourceSql, writeSourceSql } from '../scripts/opportunities/source-pilot-store.ts';

test('location counts include each role once per country and shared region', () => {
  const counts = opportunityLocationCounts([
    {locations: ['UK', 'UK', 'Germany', 'USA']},
    {locations: ['USA'], locationDetails: [{country:'GB'}]},
    {locations: ['Europe']},
  ]);
  assert.deepEqual(Object.fromEntries(counts), {GB:2, DE:1, US:1, Europe:2, 'North America':1});
});

test('legacy preferences preserve useful choices while requiring a new university stage', () => {
  const result = sanitisePreferences({ stage: ['School / Sixth Form'], locations: ['UK', 'USA', 'UAE', 'Middle East'], fields: ['Biology'] });
  assert.deepEqual(result.stage, []);
  assert.deepEqual(result.fields, ['Biology']);
  assert.deepEqual(result.locations, ['GB', 'US', 'AE', 'Middle East']);
  assert.equal(filtersFromSearchParams(new URLSearchParams('location=UK')).location, 'GB');
});

test('structured cross-region evidence wins over legacy tags and each match appears once', () => {
  const example = { ...opportunitiesV2[0], educationStages: ['PhD / Doctoral'], deadlineType: 'Not stated', deadline: undefined,
    locations: ['UK'], locationDetails: [{ country: 'Canada' }, { country: 'United States' }, { country: 'France' }] };
  assert.deepEqual(opportunityCountries(example), ['CA', 'US', 'FR']);
  assert(!locationMatches('GB', opportunityCountries(example)));
  assert.equal(filterOpportunities([example], { ...emptyOpportunityFilters, location: 'North America' }).length, 1);
  assert.equal(filterOpportunities([example], { ...emptyOpportunityFilters, location: 'FR' }).length, 1);
  assert(!inUniversityScope({ ...example, educationStages: ['School / Sixth Form', 'Graduate / Early Career'] }));
  assert(!inUniversityScope({ ...example, locationDetails: [{ country: 'Switzerland' }] }));
});

test('official adapter envelopes reconcile, and a short response is incomplete', async () => {
  const planet = await collectSource('planet', async () => Response.json({
    meta: { total: 1 }, jobs: [{ id: 1, absolute_url: 'https://job-boards.greenhouse.io/planetlabs/jobs/1', title: 'Geospatial research', location: { name: 'Canada' } }],
  }));
  assert(planet.complete);
  assert.equal(planet.postings[0].id, '1');
  const cern = await collectSource('cern', async () => Response.json({ offset: 0, totalFound: 2, content: [] }));
  assert(!cern.complete);
  assert.deepEqual(cern.postings, []);
});

const posting = { id: '1', title: 'Research internship', sourceUrl: 'https://job-boards.greenhouse.io/planetlabs/jobs/1', location: 'Canada' };
const other = { ...posting, id: '2' };
const snapshot = (day, postings, complete = true) => ({ source: 'planet', collectedAt: `2026-11-${day}T12:00:00.000Z`, postings, complete });

test('partial runs, mass removals, idempotency and delayed confirmation preserve evidence', () => {
  const original = reconcileSource({ observations: [] }, snapshot(19, [posting, other]));
  assert.strictEqual(reconcileSource(original, snapshot(19, [posting, other])), original);
  const failed = reconcileSource(original, snapshot(20, [], false));
  assert.deepEqual(failed.observations, original.observations);
  assert.deepEqual(reconcileSource(failed, snapshot(21, [])).observations, original.observations);
  const missing = reconcileSource(failed, snapshot(21, [other]));
  assert.throws(() => reviewClosure(missing.observations[0], { kind: 'absence-confirmed', evidence: 'Closed' }, missing.lastRun));
  const confirmed = reconcileSource(missing, snapshot(22, [other]));
  const close = reviewClosure(confirmed.observations[0], { kind: 'absence-confirmed', evidence: 'Employer vacancy explicitly closed' }, confirmed.lastRun);
  assert.equal(close.status, 'closed');
  assert.equal(reviewClosure(close, { kind: 'restore', evidence: 'Employer reopened the listing' }, confirmed.lastRun).status, 'pending verification');
  assert.equal(confirmed.observations[1].history.length, 1);
  const returned = reconcileSource(confirmed, snapshot(23, [posting, other]));
  assert.equal(returned.observations[0].status, 'pending verification');
  assert.equal(returned.observations[0].missingSince, undefined);
});

test('a completed PhD requirement excludes current PhD students and allows verified date expiry', () => {
  const state = reconcileSource({ observations: [] }, snapshot(19, [posting]));
  const review = { sourceUrl: posting.sourceUrl, applicationUrl: posting.sourceUrl + '#apply',
    applicationsOpen: true, policyClear: true, verifiedAt: state.lastRun, evidence: 'Listing states a completed PhD is required.',
    countries: ['CA'], educationStages: ['PhD / Doctoral'], requiresCompletedDoctorate: true,
    programmeType: 'Research placement', deadline: '2026-11-20' };
  assert.throws(() => approveObservation(state.observations[0], review, state.lastRun), /university eligibility/);
  const approved = approveObservation(state.observations[0], { ...review, educationStages: ['Graduate / Early Career'] }, state.lastRun);
  assert.equal(approved.status, 'active');
  assert.equal(expireReviewed({ ...state, observations: [approved] }, '2026-11-21T00:00:00.000Z').observations[0].status, 'closed');
});

test('the staging store rejects production targets, stale writes, and anonymous access', async () => {
  assert.throws(() => assertStagingConnection('postgresql://postgres@db.udyoobilapdbbtyvptjs.supabase.co/postgres'));
  assert.match(assertStagingConnection('postgresql://postgres@db.fnadzysokkdvolnrnzbo.supabase.co/postgres'), /sslmode=verify-full/);
  const db = new PGlite();
  try {
    await db.exec('create role anon; create role authenticated; create role service_role; create schema private');
    await db.exec(await readFile(new URL('../supabase/stemtrack-source-pilot.sql', import.meta.url), 'utf8'));
    const initial = { observations: [] };
    assert.equal((await db.exec(writeSourceSql('planet', 0, initial))).at(-1).rows[0].version, 1);
    assert.equal((await db.exec(writeSourceSql('planet', 1, initial))).at(-1).rows[0].version, 2);
    assert.deepEqual((await db.exec(writeSourceSql('planet', 1, initial))).at(-1).rows, []);
    assert.equal((await db.query(readSourceSql('planet'))).rows[0].jsonb_build_object.version, 2);
    await db.exec('set role anon');
    await assert.rejects(db.query(readSourceSql('planet')), /permission denied/);
  } finally {
    await db.close();
  }
});
