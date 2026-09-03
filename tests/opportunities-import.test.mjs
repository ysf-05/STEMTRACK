import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { read as readWorkbook, utils as sheetUtils } from 'xlsx';
import { opportunitiesV2 } from '../data/opportunities.ts';
import { industryNames, locations, opportunityTypes } from '../data/taxonomies.ts';
import { opportunityStatus } from '../lib/filters.ts';
import { isPublishableOpportunity } from '../lib/opportunities/schema.ts';
import {
  importOpportunitySource,
  writeOpportunityOutputs,
} from '../scripts/opportunities/importer.ts';

const fixture = new URL(
  './fixtures/STEMTRACK_Real_Opportunities_Seed_v1.xlsx',
  import.meta.url,
);

async function withTempDirectory(run) {
  const directory = await mkdtemp(join(tmpdir(), 'stemtrack-import-test-'));
  try {
    return await run(directory);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

function workbookRows() {
  const workbook = readWorkbook(readFileSync(fixture), { type: 'buffer', raw: true });
  return sheetUtils.sheet_to_json(workbook.Sheets.Opportunities, {
    defval: '',
    raw: true,
  });
}

async function writeRowsAsCsv(directory, name, rows) {
  const path = join(directory, name);
  const csv = sheetUtils.sheet_to_csv(sheetUtils.json_to_sheet(rows));
  await writeFile(path, csv);
  return path;
}

test('attached workbook parses all sheets and preserves the reviewed 30/1 publication split', async () => {
  const result = await importOpportunitySource(fixture.pathname);
  assert.equal(result.counts.sourceRows, 31);
  assert.equal(result.counts.validRows, 31);
  assert.equal(result.counts.publishable, 30);
  assert.equal(result.counts.held, 1);
  assert.equal(result.counts.errors, 0);
  assert.deepEqual(result.sheets, [
    'Opportunities',
    'Taxonomy',
    'Employers',
    'Source Coverage',
    'Import Notes',
    'Field Guide',
    'QA Summary',
  ]);
  assert.equal(result.employers.length, 13);

  const held = result.records.find((item) => item.sourceJobId === 'R-259130');
  assert(held);
  assert.equal(held.companyName, 'AstraZeneca');
  assert.equal(held.publish, false);
  assert.equal(held.reviewStatus, 'Hold');
  assert.equal(held.contentPolicyStatus, 'Needs review');
  assert.equal(isPublishableOpportunity(held), false);
  assert.equal(opportunitiesV2.some((item) => item.id === held.id), false);
});

test('generated public records cover all controlled launch regions and industries', () => {
  assert.equal(opportunitiesV2.length, 30);
  assert(opportunitiesV2.every(isPublishableOpportunity));
  assert(opportunitiesV2.every((item) => item.publicProjection === true));
  const coveredIndustries = new Set(opportunitiesV2.flatMap((item) => item.industries));
  const coveredLocations = new Set(opportunitiesV2.flatMap((item) => item.locations));
  assert(industryNames.every((value) => coveredIndustries.has(value)));
  assert(locations.every((value) => coveredLocations.has(value)));
  assert(opportunitiesV2.every((item) => opportunityTypes.includes(item.opportunityType)));
  assert(opportunitiesV2.every((item) => item.featured === false));
  assert(opportunitiesV2.every((item) => item.isDemo === false));
});

test('date, deadline and unknown-value semantics remain factual', async () => {
  const result = await importOpportunitySource(fixture.pathname);
  const airbus = result.records.find((item) => item.sourceJobId === 'JR10428411');
  const astraZeneca = result.records.find((item) => item.sourceJobId === 'R-258842');
  const noDeadline = result.records.find((item) => item.sourceJobId === 'R-014878');
  assert.equal(airbus.deadline, '2026-09-30');
  assert.equal(astraZeneca.deadline, '2026-09-12');
  assert.equal(opportunityStatus(astraZeneca, new Date('2026-09-03T00:00:00Z')), 'Closing soon');
  assert.equal(opportunityStatus(airbus, new Date('2026-10-01T00:00:00Z')), 'Closed');
  assert.equal(noDeadline.deadlineType, 'Not stated');
  assert.equal(noDeadline.deadline, undefined);
  assert.equal(noDeadline.workFormat, undefined);
  assert.equal(opportunityStatus(noDeadline, new Date('2026-09-03T00:00:00Z')), 'Deadline not stated');

  const rolling = { ...noDeadline, deadlineType: 'Rolling' };
  assert.equal(opportunityStatus(rolling), 'Rolling');
});

test('multi-location records retain full structured geography but use concise labels', async () => {
  const result = await importOpportunitySource(fixture.pathname);
  const medtronic = result.records.find((item) => item.sourceJobId === 'R73623');
  assert.equal(medtronic.locationDisplayText, '21 US locations');
  assert.equal(medtronic.locationDetails.length, 5);
  assert(medtronic.locationDetails.some((location) => location.city?.includes('Fridley')));
});

test('source identities generate stable unique IDs and slugs across repeated imports', async () => {
  const first = await importOpportunitySource(fixture.pathname);
  const second = await importOpportunitySource(fixture.pathname);
  assert.deepEqual(
    first.records.map(({ id, slug }) => ({ id, slug })),
    second.records.map(({ id, slug }) => ({ id, slug })),
  );
  assert.equal(new Set(first.records.map((item) => item.id)).size, 31);
  assert.equal(new Set(first.records.map((item) => item.slug)).size, 31);
  assert.equal(first.diagnostics.filter((item) => item.column === 'source_job_id').length, 2);
});

test('CSV export uses the same normalisation path as XLSX', async () => {
  await withTempDirectory(async (directory) => {
    const rows = workbookRows();
    const csvPath = await writeRowsAsCsv(directory, 'opportunities.csv', rows);
    const result = await importOpportunitySource(csvPath);
    assert.equal(result.counts.sourceRows, 31);
    assert.equal(result.counts.validRows, 31);
    assert.equal(result.counts.publishable, 30);
    assert.equal(result.counts.errors, 0);
    assert.equal(result.employers.length, 0);
  });
});

test('validation rejects malformed taxonomy, URLs, locations, duplicates and publish contradictions', async () => {
  await withTempDirectory(async (directory) => {
    const [first, second] = workbookRows();
    const invalid = {
      ...first,
      opportunity_type: 'Summer job',
      location_details: 'London, United Kingdom',
      application_url: 'http://example.com/apply',
      review_status: 'Hold',
      publish: true,
    };
    const duplicate = { ...second, ...Object.fromEntries(['company_id', 'source_platform', 'source_job_id'].map((key) => [key, invalid[key]])) };
    const csvPath = await writeRowsAsCsv(directory, 'invalid.csv', [invalid, duplicate]);
    const result = await importOpportunitySource(csvPath);
    assert(result.counts.errors >= 5);
    assert(result.diagnostics.some((item) => item.column === 'opportunity_type'));
    assert(result.diagnostics.some((item) => item.column === 'location_details'));
    assert(result.diagnostics.some((item) => item.column === 'application_url'));
    assert(result.diagnostics.some((item) => item.error.includes('Duplicate source identity')));
    assert(result.diagnostics.some((item) => item.error.includes('safety gates fail')));
  });
});

test('write mode emits review, public, metadata and employer-registry artifacts', async () => {
  await withTempDirectory(async (directory) => {
    const result = await importOpportunitySource(fixture.pathname);
    await writeOpportunityOutputs(result, directory, '2026-09-03T12:00:00.000Z');
    const review = JSON.parse(await readFile(join(directory, 'opportunities.json'), 'utf8'));
    const publicData = JSON.parse(await readFile(join(directory, 'public-opportunities.json'), 'utf8'));
    const metadata = JSON.parse(await readFile(join(directory, 'opportunity-import-meta.json'), 'utf8'));
    const employers = JSON.parse(await readFile(join(directory, 'employer-source-registry.json'), 'utf8'));
    assert.equal(review.records.length, 31);
    assert.equal(publicData.records.length, 30);
    assert.equal(publicData.records.some((item) => 'internalNotes' in item), false);
    assert.equal(publicData.records.some((item) => 'contentFlags' in item), false);
    assert.equal(publicData.records.some((item) => 'contentPolicyStatus' in item), false);
    assert.equal(publicData.records.some((item) => 'reviewStatus' in item), false);
    assert.equal(publicData.records.some((item) => 'publish' in item), false);
    assert.equal(metadata.importedAt, '2026-09-03T12:00:00.000Z');
    assert.equal(employers.records.length, 13);
  });
});
