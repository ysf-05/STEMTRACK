import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { opportunitiesV2 } from '../data/opportunities.ts';
import { createOpportunityRepository } from '../lib/opportunities/repository.ts';
import { opportunityCoverage } from '../scripts/opportunities/coverage.ts';
import { selectHomepageOpportunities } from '../lib/home-opportunities.ts';
import { opportunityStatus } from '../lib/filters.ts';

const now = new Date('2026-09-13T12:00:00Z');
const item = opportunitiesV2[0];
const closed = { ...item, id: 'closed', slug: 'closed', deadlineType: 'Fixed', deadline: '2020-01-01' };
const privateItem = { ...item, id: 'private', slug: 'private', recordKind: 'private-review', publish: true, reviewStatus: 'Approved', contentPolicyStatus: 'Clear' };

test('repository snapshot resolves stable IDs/slugs, rejects private rows and preserves public closed details', () => {
  const repository = createOpportunityRepository([item, closed, privateItem, { ...item, verified: false }]);
  assert.deepEqual(repository.listPublic(), [item, closed]);
  assert.equal(repository.findPublicById(item.id), item);
  assert.equal(repository.findPublicBySlug(item.slug), item);
  assert.equal(repository.findPublicById('private'), undefined);
  assert.equal(repository.findPublicBySlug('missing'), undefined);
  assert.deepEqual(repository.listCurrent(now), [item]);
  repository.listPublic().pop();
  assert.equal(repository.listPublic().length, 2);
  assert.deepEqual(createOpportunityRepository([]).listPublic(), []);
});

test('expiry rules never guess unknown deadlines; homepage excludes expired or private featured records', () => {
  assert.equal(opportunityStatus(closed, now), 'Closed');
  assert.equal(opportunityStatus({ ...item, deadlineType: 'Not stated', deadline: undefined }, now), 'Deadline not stated');
  assert.equal(opportunityStatus({ ...item, deadlineType: 'Rolling', deadline: undefined }, now), 'Rolling');
  assert.equal(opportunityStatus({ ...item, deadlineType: 'Fixed', deadline: '2026-09-20' }, now), 'Closing soon');
  assert.equal(opportunityStatus({ ...item, deadlineType: 'Fixed', deadline: '2026-12-20' }, now), 'Open');
  assert.deepEqual(selectHomepageOpportunities([{ ...closed, featured: true }, privateItem, item], 3, now), [item]);
});

test('UI runtime never imports static or private opportunity files; async source stays server-only', () => {
  const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? files(dir + '/' + entry.name) : [dir + '/' + entry.name]);
  for (const file of files('components').filter((file) => file.endsWith('.tsx'))) {
    const source = readFileSync(file, 'utf8');
    assert(!/from ['"][^'"]*data\/(opportunities|generated)/.test(source), file);
    if (source.startsWith("'use client'")) assert(!source.includes('source.server'), file);
  }
  assert(readFileSync('lib/opportunities/source.server.ts', 'utf8').includes("import 'server-only'"));
  assert(readFileSync('components/insights/InsightArticle.tsx', 'utf8').includes('isCurrentPublicOpportunity(item)'));
});

test('coverage reports are reproducible, detect duplicate identities and malformed URLs, and count geography once per record', () => {
  const review = [{ ...privateItem, sourceIdentityKey: 'same', sourceUrl: 'broken' }, { ...privateItem, sourceIdentityKey: 'same' }];
  const publicItem = { ...item, locationDetails: [{country:'USA',region:'USA'}, {country:'USA',region:'USA'}] };
  const report = opportunityCoverage(review, [publicItem], '2026-09-13');
  assert.deepEqual(report, opportunityCoverage(review, [publicItem], '2026-09-13'));
  assert.equal(report.country.USA, 1);
  assert.deepEqual(report.duplicateSourceIdentities, [{identity:'same',count:2}]);
  assert.equal(report.urlIssues.length, 1);
  assert.equal(report.opportunityType['Scholarship / fellowship'], 0);
});
