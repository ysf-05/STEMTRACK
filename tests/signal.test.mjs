import test from 'node:test';
import assert from 'node:assert/strict';
import { complete, utcDay } from '../lib/signal.ts';
test('UTC streak changes once a day and resets after missed days', () => {
  const day = utcDay(Date.parse('2026-12-21T23:59:59Z'));
  assert.equal(utcDay(Date.parse('2026-12-22T00:00:00Z')), day + 1);
  const score = complete(null, day);
  assert.equal(complete(score, day), score);
  assert.equal(complete(score, day + 1).streak, 2);
  assert.equal(complete(score, day + 2).streak, 1);
});
