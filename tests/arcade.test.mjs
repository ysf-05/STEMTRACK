import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { handleArcade, allowedHandle } from '../lib/arcade.server.ts';
import { lockCode, sprint } from '../lib/daily-games.ts';
const database = () => {
  const sql = new DatabaseSync(':memory:');
  sql.exec(readFileSync(new URL('../lib/arcade.sql', import.meta.url), 'utf8'));
  return {
    batch: async (items) => Promise.all(items.map((item) => item.run())),
    prepare: (query) => ({
      bind: (...params) => {
        const stmt = sql.prepare(query);
        return {
          first: () => stmt.get(...params),
          all: () => ({ results: stmt.all(...params) }),
          run: () => ({ meta: stmt.run(...params) }),
        };
      },
    }),
  };
};
function request(game, body, period = 'all', origin = 'https://stemtrack.org') {
  const text = JSON.stringify(body);
  return new Request(
    'https://stemtrack.org/api/arcade?game=' + game + '&period=' + period,
    body
      ? {
          method: 'POST',
          body: text,
          headers: {
            origin,
            'Content-Type': 'application/json',
            'Content-Length': String(Buffer.byteLength(text)),
          },
        }
      : {},
  );
}
test('only opt-in verified scores show, once per round, fastest across days for each alias', async () => {
  const db = database();
  let now = 20808 * 86400000;
  const play = (body, period) =>
    handleArcade(request('signal', body, period), db, false, now);
  const top = async (period) =>
    (await (await play(undefined, period)).json()).rows;
  for (const [ms, name] of [
    [9000, 'Alpine'],
    [3600, 'Pine'],
    [5000, 'ALPINE'],
  ]) {
    const { day, id } = await (await play({ action: 'start' })).json();
    now += ms;
    assert.equal(
      (await play({ action: 'finish', id, proof: '0000', score: 1 })).status,
      422,
    );
    const finish = { action: 'finish', id, proof: lockCode(day) };
    assert.equal(
      (await (await play(finish)).json()).score,
      Math.ceil(ms / 100),
    );
    assert.equal((await play(finish)).status, 422);
    assert.deepEqual(await top('today'), []);
    assert.equal(
      (await play({ action: 'publish', id, name: 'sh1t' })).status,
      400,
    );
    const post = { action: 'publish', id, name };
    assert.equal((await play(post)).status, 200);
    assert.equal((await play(post)).status, 409);
    now += 86400000;
  }
  assert.deepEqual(
    (await top('all')).map((row) => row.score),
    [36, 50],
  );
  assert.deepEqual(await top('today'), []);
});
test('declines cross-site requests, invalid names, unverified rounds and out-of-window submissions', async () => {
  const db = database();
  const start = { action: 'start' };
  assert.equal(
    (
      await handleArcade(
        request('sum', start, 'all', 'https://example.net'),
        db,
        false,
      )
    ).status,
    403,
  );
  assert.equal(
    (await handleArcade(request('sum', start), undefined, false)).status,
    503,
  );
  for (const word of [
    'admin',
    'hi',
    'x y',
    'f_u_c_k',
    '5h1t',
    '<x>',
    'StemtrackTeam',
    'a'.repeat(17),
  ])
    assert(!allowedHandle(word));
  assert(allowedHandle('Pine_25'));
  const post = (body, time) =>
    handleArcade(request('sum', body), db, false, time);
  const { day, id } = await (await post(start, 0)).json();
  const publish = { action: 'publish', name: 'Peak88', id };
  assert.equal((await post(publish, 5000)).status, 409);
  const finish = {
    action: 'finish',
    id,
    proof: [sprint(day, 0).answer],
    score: 100,
  };
  assert.equal((await post(finish, 5000)).status, 422);
  assert.equal((await (await post(finish, 60100)).json()).score, 1);
  assert.equal((await post(publish, 3600001)).status, 409);
});
