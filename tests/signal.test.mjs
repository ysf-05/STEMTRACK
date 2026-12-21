import test from 'node:test';
import assert from 'node:assert/strict';
import {
  complete,
  initialSignal,
  puzzle,
  utcDay,
  wave,
} from '../lib/signal.ts';

test('140 distinct daily signals, exact slider solution and distinct practice', () => {
  const signals = new Set();
  for (let day = 20000; day < 20140; day++) {
    const target = puzzle(day);
    assert.ok(target.cycles >= 2 && target.cycles <= 6);
    assert.ok(target.amplitude >= 2 && target.amplitude <= 5);
    assert.ok(
      target.phase > 0 && target.phase <= 315 && target.phase % 45 === 0,
    );
    assert.notDeepEqual(target, puzzle(day, 1));
    assert.notEqual(wave(target), wave(initialSignal));
    signals.add(wave(target));
  }
  assert.equal(signals.size, 140);
});
test('UTC streak changes once a day and resets after missed days', () => {
  const day = utcDay(Date.parse('2026-12-21T23:59:59Z'));
  assert.equal(utcDay(Date.parse('2026-12-22T00:00:00Z')), day + 1);
  const score = complete(null, day);
  assert.equal(complete(score, day), score);
  assert.equal(complete(score, day + 1).streak, 2);
  assert.equal(complete(score, day + 2).streak, 1);
});
