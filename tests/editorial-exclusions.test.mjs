import assert from 'node:assert/strict';
import test from 'node:test';
import {
  editorialExclusion,
  hasFinanceDuties,
  isEditoriallyExcluded,
  isFinanceEmployer,
  isFinanceRole,
} from '../lib/opportunities/editorial-exclusions.ts';
import {
  isCurrentPublicOpportunity,
  isPublicOpportunity,
} from '../lib/opportunities/discovery.ts';
import {
  currentStudyStages,
  ethicalReview,
} from '../scripts/opportunities/eligibility-evidence.mjs';
import { triagePosting } from '../scripts/opportunities/source-triage.ts';

const role = (values) => ({
  id: 'opp-1',
  slug: 'role-1',
  title: 'Software Engineering Intern',
  companyName: 'Bosch',
  summary: 'Build embedded software.',
  description: 'Design and test firmware.',
  sourceUrl: 'https://example.com/jobs/1',
  applicationUrl: 'https://example.com/jobs/1',
  recordKind: 'public',
  publicProjection: true,
  verified: true,
  isDemo: false,
  locations: ['UK'],
  locationDetails: [{ country: 'United Kingdom', region: 'Europe' }],
  educationStages: ['Undergraduate'],
  industries: ['Technology'],
  stemFields: ['Engineering'],
  deadlineType: 'Not stated',
  dateAdded: '2026-12-21',
  lastVerified: '2026-12-21',
  programmeDetails: [],
  eligibilityNotes: [],
  ...values,
});

test('financial employers are excluded even for engineering roles', () => {
  for (const name of [
    'HSBC',
    'Barclays Bank UK',
    'J.P. Morgan',
    'JPMorgan Chase & Co',
    'Allianz SE',
    'BlackRock',
    'Stripe',
    'Bloomberg',
    'Zurich Insurance',
    'Emirates NBD',
    'Jane Street',
    'Light',
  ])
    assert.equal(isFinanceEmployer(name), true, name);
  for (const name of [
    'UK Biobank',
    'Airbus',
    'Johnson Matthey',
    'SGS',
    'Lightmatter',
    'Capita',
    'Wise Robotics',
    'Block Engineering',
    'NHS Blood Bank',
  ])
    assert.equal(isFinanceEmployer(name), false, name);
});

test('finance titles are excluded and technical senses are kept', () => {
  for (const title of [
    'Finance Intern',
    'Financial Analyst Intern',
    'Accounting Co-op',
    'Internal Audit Graduate',
    'Tax Associate',
    'Quantitative Trading Intern',
    'Power Trading Analyst',
    'Actuarial Graduate',
    'Praktikum Controlling',
    'Payments Software Engineer',
    'Venture Capital Investment Analysis',
    'Treasury Intern',
    'Credit Risk Data Scientist',
    'Stage contrôle de gestion',
  ])
    assert.equal(isFinanceRole(title), true, title);
  for (const title of [
    'Carbon Accounting Intern',
    'Energy Audit Engineer',
    'Embankment Design Graduate',
    'Motor Controller Firmware Intern',
    'Quality Assurance Intern',
    'Battery Bank Test Engineer',
    'Water Asset Management Engineer',
    'Failure Investigation Engineer',
    'Cost Engineering Co-op',
    'Audit & Inspection Intern',
    'Controls Engineer',
  ])
    assert.equal(isFinanceRole(title), false, title);
});

test('incidental finance wording does not drop engineering work', () => {
  for (const text of [
    'We offer private medical insurance, life assurance and financial security for you and your family.',
    'Our customers span healthcare, financial services, manufacturing and retail.',
    'Consider the wider financial and commercial implications of the water design.',
    'Degree in engineering, mathematics, finance or a related subject.',
    'Investigate trade-offs between power and performance. Bank holidays are paid.',
    'Partner with finance, legal and engineering colleagues.',
  ])
    assert.equal(hasFinanceDuties(text), false, text);
  for (const text of [
    'You will join our finance team and automate reports.',
    'Build trading platforms and maintain the general ledger.',
    'Our clients include banks and insurers.',
    'Support investment banking analysts.',
  ])
    assert.equal(hasFinanceDuties(text), true, text);
});

test('active discovery hides excluded records while saved links still resolve', () => {
  const now = new Date('2026-12-21T12:00:00Z');
  const engineering = role({});
  const finance = role({
    title: 'Software Engineer Intern',
    businessUnit: 'Financial Services',
  });
  assert.equal(isCurrentPublicOpportunity(engineering, now), true);
  assert.equal(isCurrentPublicOpportunity(finance, now), false);
  assert.equal(isPublicOpportunity(finance), true);
  assert.equal(isEditoriallyExcluded(finance), true);
  assert.equal(
    editorialExclusion(role({ title: 'Missile Systems Graduate Engineer' })),
    'excluded-activity',
  );
});

test('ingestion applies the same gate', () => {
  assert.equal(
    ethicalReview('Data Science Intern', 'Analyse sensor data.', '', {
      companyName: 'Barclays',
    }),
    'finance-employer',
  );
  assert.equal(
    ethicalReview('Accounting Intern', 'Analyse data.', ''),
    'finance-role',
  );
  assert.equal(
    ethicalReview(
      'Mechanical Intern',
      'Design pumps.',
      'We offer dental insurance.',
    ),
    null,
  );
  assert.equal(
    triagePosting('Finance Intern', 'Engineering company', 'Germany').reason,
    'excluded-role',
  );
});

test('study stages come only from current-study statements', () => {
  assert.deepEqual(
    currentStudyStages(
      'Currently pursuing a BS or MS degree in Electrical Engineering.',
    ),
    ['Undergraduate', 'Master’s / Postgraduate'],
  );
  assert.deepEqual(
    currentStudyStages('PhD level students majoring in Computer Science.'),
    ['PhD / Doctoral'],
  );
  assert.deepEqual(
    currentStudyStages(
      'Bachelor’s degree in engineering and two years of experience.',
    ),
    [],
  );
  assert.deepEqual(
    currentStudyStages('Studying a degree in Electronics Engineering.'),
    [],
  );
});

test('French and German adverts yield the stated study stage', () => {
  assert.deepEqual(
    currentStudyStages(
      'Vous préparez un diplôme de niveau Bac+5 en école d’ingénieurs.',
    ),
    ['Master’s / Postgraduate'],
  );
  assert.deepEqual(
    currentStudyStages(
      'Vous préparez un diplôme de niveau Bac+2 ou Bac+3 de type BUT.',
    ),
    ['Undergraduate'],
  );
  assert.deepEqual(
    currentStudyStages(
      'Laufendes Bachelor- oder Masterstudium im Maschinenbau.',
    ),
    ['Undergraduate', 'Master’s / Postgraduate'],
  );
  assert.deepEqual(
    currentStudyStages(
      'Du bist immatrikuliert in einem Studiengang Maschinenbau (Bachelor oder Master).',
    ),
    ['Undergraduate', 'Master’s / Postgraduate'],
  );
  assert.equal(
    ethicalReview(
      'Stage ingénieur',
      'Conception de systèmes.',
      'Programme de défense et espace.',
    ),
    'policy or intake review',
  );
});
