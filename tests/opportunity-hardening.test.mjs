import test from 'node:test';
import assert from 'node:assert/strict';
import { opportunitiesV2 } from '../data/opportunities.ts';
import { careersV2 } from '../data/careers.ts';
import { emptyPreferences } from '../lib/preferences.ts';
import { scoreCareer } from '../lib/recommendations.ts';
import {
  relatedCareersFor,
  relatedOpportunitiesFor,
} from '../lib/opportunities/related.ts';
import {
  importOpportunitySource,
  writeOpportunityOutputs,
} from '../scripts/opportunities/importer.ts';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const fixture = new URL(
  './fixtures/STEMTRACK_Real_Opportunities_Seed_v1.xlsx',
  import.meta.url,
);

test('review records expose stable identity strategy and honest lifecycle timestamps', async () => {
  const importedAt = '2026-09-03T12:34:56.000Z';
  const result = await importOpportunitySource(fixture.pathname, importedAt);
  const primary = result.records.find((item) => item.sourceJobId === 'R-014878');
  const fallback = result.records.find(
    (item) => item.companyName === 'Climeworks' && item.title.includes('Sorbent'),
  );
  assert(primary);
  assert(fallback);
  assert.equal(primary.recordKind, 'private-review');
  assert.equal(primary.sourceIdentityStrategy, 'source-job-id');
  assert.equal(primary.sourceIdentityKey, 'johnson-matthey|workday|r-014878');
  assert.equal(fallback.sourceIdentityStrategy, 'fallback-fingerprint');
  assert.match(fallback.sourceIdentityKey, /climeworks\|intern in sorbent characterization/);
  assert.equal(primary.firstSeenAt, '2026-09-03T00:00:00.000Z');
  assert.equal(primary.lastSeenAt, '2026-09-03T00:00:00.000Z');
  assert.equal(primary.lastImportedAt, importedAt);
  assert.equal(primary.reviewedAt, '2026-09-03T00:00:00.000Z');

  const held = result.records.find((item) => item.sourceJobId === 'R-259130');
  assert(held);
  assert.deepEqual(held.contentFlagCodes, [
    'mixed_excluded_business_area',
    'requires_manual_policy_review',
  ]);
  assert(result.records.filter((item) => item.publish).every((item) => item.contentFlagCodes.length === 0));
});

test('public projection strips workflow data and removes editorial process wording', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'stemtrack-hardening-'));
  try {
    const result = await importOpportunitySource(
      fixture.pathname,
      '2026-09-03T12:00:00.000Z',
    );
    await writeOpportunityOutputs(result, directory);
    const review = JSON.parse(await readFile(join(directory, 'opportunities.json')));
    const publicData = JSON.parse(
      await readFile(join(directory, 'public-opportunities.json')),
    );
    const privateFields = [
      'sourcePlatform',
      'sourceJobId',
      'sourceIdentityKey',
      'sourceIdentityStrategy',
      'firstSeenAt',
      'lastSeenAt',
      'lastImportedAt',
      'reviewedAt',
      'contentPolicyStatus',
      'contentFlags',
      'contentFlagCodes',
      'reviewStatus',
      'publish',
      'internalNotes',
    ];
    assert.equal(review.records.length, 31);
    assert.equal(publicData.records.length, 30);
    assert(publicData.records.every((item) => item.recordKind === 'public'));
    for (const field of privateFields)
      assert(publicData.records.every((item) => !(field in item)), field);

    const copy = publicData.records.flatMap((item) => [
      item.summary,
      item.description,
      ...(item.eligibilityNotes ?? []),
      ...(item.languageRequirements ?? []),
      ...(item.programmeDetails ?? []),
      item.visaNotes ?? '',
    ]).join('\n');
    assert.doesNotMatch(
      copy,
      /\b(?:confirm|source (?:includes|also asks|does not state)|official listing|source listing|source page|no prerequisite experience stated)\b/i,
    );
    assert.match(copy, /Applicants must meet the employer’s nicotine-free requirement/);
    assert.match(copy, /The employer asks for relevant clinical-research\/administrative experience/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('related opportunities require meaningful signals and exclude weak, held and closed records', async () => {
  const current = opportunitiesV2.find((item) => item.title === 'Engineering Apprentice (Mech)');
  const medtronic = opportunitiesV2.find((item) => item.title === 'Engineering Intern – Summer 2027');
  const siemensUae = opportunitiesV2.find((item) => item.title === 'Electrical Engineering Internship');
  assert(current && medtronic && siemensUae);
  const results = relatedOpportunitiesFor(current, opportunitiesV2, {
    now: new Date('2026-09-03T00:00:00Z'),
  });
  assert(!results.some(({ item }) => item.id === medtronic.id));
  assert(!results.some(({ item }) => item.id === siemensUae.id));
  assert(!results.some(({ item }) => item.companyName === 'Johnson Matthey'));
  assert(results.every(({ score }) => score >= 8));

  const source = await importOpportunitySource(fixture.pathname);
  const held = source.records.find((item) => item.sourceJobId === 'R-259130');
  const closed = { ...medtronic, id: 'closed-fixture', deadlineType: 'Fixed', deadline: '2026-01-01' };
  assert(held);
  assert.equal(
    relatedOpportunitiesFor(current, [current, medtronic, siemensUae, held, closed], {
      now: new Date('2026-09-03T00:00:00Z'),
    }).length,
    0,
  );
});

test('related careers rank technical pathways ahead of generic advisory careers', () => {
  const asml = opportunitiesV2.find((item) => item.title.includes('investigation of optical systems'));
  assert(asml);
  const results = relatedCareersFor(asml, careersV2);
  const direct = results.findIndex(({ item }) => item.id === 'semiconductor-process-engineer');
  const strategy = results.findIndex(({ item }) => item.id === 'strategy-consultant');
  assert(direct >= 0);
  assert(strategy === -1 || direct < strategy);
  assert(results.length <= 3);
  assert(results.every(({ score }) => score >= 15));
  const medtronic = opportunitiesV2.find((item) => item.title === 'Engineering Intern – Summer 2027');
  assert(medtronic);
  assert(!relatedCareersFor(medtronic, careersV2).some(({ item }) => item.id === 'strategy-consultant'));
});

test('career confidence needs multiple dimensions for an Excellent match', () => {
  const semiconductor = careersV2.find((item) => item.id === 'semiconductor-process-engineer');
  const strategy = careersV2.find((item) => item.id === 'strategy-consultant');
  assert(semiconductor && strategy);
  const fieldOnly = {
    ...emptyPreferences,
    fields: ['Engineering', 'Physics'],
  };
  assert.notEqual(scoreCareer(semiconductor, fieldOnly).label, 'Excellent match');

  const researchProfile = {
    ...fieldOnly,
    stage: ['Master’s / Postgraduate'],
    work: ['Discover & Research', 'Analyse & Model'],
    industries: ['Semiconductors', 'Technology'],
  };
  assert.equal(scoreCareer(semiconductor, researchProfile).label, 'Excellent match');
  assert.notEqual(scoreCareer(strategy, researchProfile).label, 'Excellent match');
  assert(scoreCareer(semiconductor, researchProfile).score > scoreCareer(strategy, researchProfile).score);
});
