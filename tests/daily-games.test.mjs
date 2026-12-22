import test from 'node:test';
import assert from 'node:assert/strict';
import {
  relayBoard,
  ports,
  connected,
  solved,
  rotate,
  sprint,
  lockCode,
  validGuess,
  clues,
  verifyPlay,
} from '../lib/daily-games.ts';

test('every daily and practice circuit starts unsolved and has a complete reachable solution', () => {
  const variants = new Set();
  for (let day = 20400; day < 21130; day++) {
    for (const practice of [0, 1]) {
      const { start, end, solution, tiles } = relayBoard(day, practice);
      assert.deepEqual(tiles, relayBoard(day, practice).tiles);
      assert.equal(start % 4, 0);
      assert.equal(end % 4, 3);
      assert.equal(solved(tiles, start, end), false);
      assert.equal(solved(solution, start, end), true);
      assert.equal(connected(solution, start).size, 16);
      solution.forEach((cell, i) => {
        assert.equal(ports.filter((p) => cell & p).length, 2);
        let rotated = tiles[i];
        const candidates = [];
        for (let j = 0; j < 4; j++) {
          candidates.push(rotated);
          rotated = rotate(rotated);
        }
        assert.ok(candidates.includes(cell));
        assert.equal(rotated, tiles[i]);
      });
      variants.add(tiles.join(','));
    }
  }
  assert.ok(variants.size > 1400);
});
test('a break, a wrapped edge or an unconnected output cannot win', () => {
  const { start, end, solution } = relayBoard(21010);
  assert.equal(
    solved(
      solution.map((v, i) => (i === end ? 0 : v)),
      start,
      end,
    ),
    false,
  );
  assert.equal(connected(Array(16).fill(10), 0).size, 4);
});
test('sprints cover four operations, exact integers and reproducible scoring', () => {
  for (let day = 20400; day < 20800; day++) {
    const ops = new Set();
    for (let n = 0; n < 32; n++) {
      const { question, answer } = sprint(day, n);
      const [x, op, y] = question.split(' ');
      ops.add(op);
      assert.equal(
        { '+': +x + +y, '−': x - y, '×': x * y, '÷': x / y }[op],
        answer,
      );
      assert(Number.isInteger(answer) && answer > 0);
    }
    assert.equal(ops.size, 4);
  }
  const answers = Array.from({ length: 12 }, (_, i) => sprint(31, i).answer);
  assert.equal(verifyPlay('sum', 31, 60005, answers), 12);
  assert.equal(verifyPlay('sum', 31, 55000, answers), null);
  assert.equal(verifyPlay('sum', 31, 60005, [...answers, 0]), null);
  assert.equal(verifyPlay('sum', 31, 90000, answers), null);
});
test('signal lock has distinct digits, positional clues and verified timing', () => {
  for (let day = 20400; day < 20800; day++) {
    const code = lockCode(day);
    assert(validGuess(code));
    assert.equal(verifyPlay('signal', day, 5090, code), 51);
    assert.equal(verifyPlay('signal', day, 5090, '1111'), null);
    const board = relayBoard(day);
    assert.equal(verifyPlay('relay', day, 6720, board.solution), 68);
    assert.equal(verifyPlay('relay', day, 6720, Array(16).fill(15)), null);
  }
  assert.deepEqual(clues('1234', '1435'), [
    'locked',
    'misplaced',
    'locked',
    'absent',
  ]);
});
