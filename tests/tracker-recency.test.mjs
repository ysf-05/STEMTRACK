import assert from 'node:assert/strict';
import test from 'node:test';
import { opportunityRecency } from '../lib/opportunities/recency.ts';

test('compact recency uses the original employer date and gives discovery dates a different label', () => {
  const now = new Date('2026-11-21T12:00:00Z');
  assert.deepEqual(
    opportunityRecency(
      { dateAdded: '2026-11-20', sourcePostedDate: '2026-11-18' },
      now,
    ),
    {
      date: '2026-11-18',
      label: 'Posted 3 days ago',
    },
  );
  assert.equal(
    opportunityRecency({ dateAdded: '2026-10-21' }, now).label,
    'Added 1 month ago',
  );
  assert.equal(opportunityRecency({ dateAdded: 'invalid' }, now), null);
  assert.equal(opportunityRecency({ dateAdded: '2026-11-22' }, now), null);
});
