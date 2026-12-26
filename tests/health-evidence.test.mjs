import test from 'node:test';
import assert from 'node:assert/strict';
import { healthEvidence } from '../scripts/opportunities/health-evidence.mjs';
import { classifyDetail } from '../scripts/opportunities/smart-detail-review.mjs';
import { inIntakeScope } from '../scripts/opportunities/collect-smart-details.mjs';
import { greenhouseTriage } from '../scripts/opportunities/source-pilot.ts';
import { opportunityRoleCategory } from '../lib/opportunities/role-category.ts';

function review(qualification, checkedAt = '2026-12-26T11:00:00Z') {
  const title = 'Medical Writing Intern, Medical Communications';
  return classifyDetail(
    'precision-aq',
    {
      posting: {
        id: '456',
        title,
        location: 'Remote, United States',
        sourceUrl: 'https://job-boards.greenhouse.io/precisionaq/jobs/456',
        triage: { countries: ['US'] },
      },
      status: 'pending verification',
    },
    {
      inline: {
        content:
          'Internship evaluating scientific literature and analysing clinical evidence. <p>Required experience</p><li>' +
          qualification +
          '</li>',
      },
    },
    checkedAt,
    { allStages: true },
  );
}

test('medical writing uses the required candidate window without inventing an application deadline', () => {
  const qualification =
    'PhD or PharmD candidates expected to graduate by June 2027';
  const result = review(qualification);
  const evidence = result.row.eligibilityReview;
  assert.deepEqual(evidence.educationStages, ['PhD / Doctoral']);
  assert.equal(evidence.graduationWindow, 'Expected to graduate by June 2027');
  assert.equal(evidence.deadline, undefined);
  assert.equal(
    opportunityRoleCategory({
      title: result.row.posting.title,
      ...result.copy,
    }),
    'health',
  );
  assert.throws(
    () => review(qualification, '2027-07-01T00:00:00Z'),
    /past intake/,
  );
  assert.throws(() => review('A completed PhD is required.'));
  assert.throws(() =>
    review(
      'You will meet PhD or PharmD candidates expected to graduate by June 2027.',
    ),
  );
  assert.throws(() => review(qualification + '. A completed PhD is required.'));
});
test('a biology employer, a passing mention of immunology or a generic analyst job is insufficient', () => {
  const role = 'Novel CAR Design Intern';
  const q =
    'Immunology. Students currently pursuing BS, MS, or PhD will be considered.';
  const work = 'Use flow cytometry to study CAR-T cell therapies.';
  assert.deepEqual(healthEvidence('legend-biotech', role, work, q).stages, [
    'Undergraduate',
    'Master’s / Postgraduate',
    'PhD / Doctoral',
  ]);
  assert.equal(
    healthEvidence('legend-biotech', role, work, 'Interest in immunology.'),
    undefined,
  );
  assert.equal(
    healthEvidence(
      'legend-biotech',
      role,
      'Attend corporate planning meetings.',
      q,
    ),
    undefined,
  );
  assert.equal(healthEvidence('other', role, work, q), undefined);
  assert.equal(inIntakeScope('heartflow', 'Sales Intern'), false);
  assert.equal(
    inIntakeScope('neptune-medical', 'Clinical Development Engineering Co-op'),
    true,
  );
  const device = healthEvidence(
    'tactile-medical',
    'Quality Systems Intern',
    'Medical device MDSAP audit',
    'Engineering',
  );
  assert.equal(device.stages, undefined);
  assert.equal(
    opportunityRoleCategory({
      title: 'Quality Systems Intern',
      roleFamily: device.family,
      summary: '',
    }),
    'health',
  );
  assert.equal(
    opportunityRoleCategory({
      title: 'Software Development Intern',
      summary: 'Clinical diagnostics',
    }),
    'technology',
  );
});
test('a missing or mismatched office cannot resolve a bare location at a new employer', () => {
  const role = {
    title: 'System Test Intern',
    location: { name: 'San Francisco, California' },
    offices: [{ name: 'San Francisco' }],
  };
  assert.deepEqual(greenhouseTriage(role, 'heartflowinc').countries, ['US']);
  assert.deepEqual(
    greenhouseTriage({ ...role, offices: [] }, 'heartflowinc').countries,
    [],
  );
  assert.deepEqual(greenhouseTriage(role, 'other').countries, []);
});
