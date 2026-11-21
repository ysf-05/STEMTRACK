import assert from 'node:assert/strict';
import test from 'node:test';
import { opportunityRoleCategory } from '../lib/opportunities/role-category.ts';
import { latestListingVerification } from '../lib/opportunities/verification-summary.ts';
import {
  filtersFromSearchParams,
  filtersToSearchParams,
} from '../lib/filters.ts';

test('opportunity identifiers reflect the role and keep vague records neutral', () => {
  const employer = {
    companyName: 'Pharmaceutical Company',
    industries: ['Pharmaceuticals'],
    summary: '',
  };
  assert.equal(
    opportunityRoleCategory({
      ...employer,
      title: 'Software Engineering Intern',
    }),
    'technology',
  );
  assert.equal(
    opportunityRoleCategory({
      ...employer,
      title: 'Laboratory Research Intern',
    }),
    'research',
  );
  assert.equal(
    opportunityRoleCategory({
      ...employer,
      title: 'Drug Discovery Research Intern',
    }),
    'health',
  );
  assert.equal(
    opportunityRoleCategory({ ...employer, title: 'Graduate Programme' }),
    undefined,
  );
  const result = filtersFromSearchParams(
    new URLSearchParams('category=technology&function=Analytics'),
  );
  assert.equal(result.category, 'technology');
  assert.equal(
    filtersToSearchParams(result, 'recent').get('category'),
    'technology',
  );
  assert.equal(
    filtersFromSearchParams(new URLSearchParams('category=__proto__')).category,
    undefined,
  );
});

test('the verification indicator only reports valid observed dates', () => {
  assert.equal(
    latestListingVerification(
      [
        { lastVerified: '2026-11-19' },
        { lastVerified: '2027-01-01' },
        { lastVerified: '2026-10-32' },
        {},
      ],
      new Date('2026-11-21T12:00Z'),
    ),
    '2026-11-19',
  );
});
