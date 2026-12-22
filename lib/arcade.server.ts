import { verifyPlay, type DailyGame } from './daily-games.ts';
import { utcDay } from './signal.ts';

export function allowedHandle(value: unknown): value is string {
  if (typeof value !== 'string' || !/^[a-zA-Z][a-zA-Z0-9_]{2,15}$/.test(value))
    return false;
  const raw = value.toLowerCase().replaceAll('_', '');
  const normal = raw.replace(
    /[01345789]/g,
    (c) =>
      ({
        '0': 'o',
        '1': 'i',
        '3': 'e',
        '4': 'a',
        '5': 's',
        '7': 't',
        '8': 'b',
        '9': 'g',
      })[c] ?? c,
  );
  const block =
    /f+u+c*k+|s+h+[i1]+t+|b+i+t+c+h+|c+u+n+t+|a+s+s+h+|n+[i1]+g+[ae]|f+a+g+|w+a+n+k+|p+o+r+n+|s+l+u+t+|d+i+c+k+|c+o+c+k+|p+u+s+s+y+|r+a+p+e+|n+a+z+i+|w+h+o+r+e+|^ass$|^admin|^moderat|^stemtrack/;
  return ![raw, normal, normal.replace(/(.)\1+/g, '$1')].some((name) =>
    block.test(name),
  );
}
const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
type Round = { game: DailyGame; day: number; started: number };
export async function handleArcade(
  req: Request,
  db: D1Database | undefined,
  local: boolean,
  now = Date.now(),
) {
  const url = new URL(req.url);
  if (!db)
    return json(
      { configured: false, rows: [] },
      req.method === 'GET' ? 200 : 503,
    );
  const game = url.searchParams.get('game');
  if (game !== 'relay' && game !== 'signal' && game !== 'sum')
    return json({ error: 'Unknown game' }, 400);
  const day = utcDay(now);
  if (req.method === 'GET') {
    const today = url.searchParams.get('period') === 'today';
    const best = game === 'sum' ? 'max' : 'min';
    const query = db.prepare(
      'SELECT handle, ' +
        best +
        '(score) AS score FROM arcade_rounds WHERE game=? AND published IS NOT NULL' +
        (today ? ' AND day=?' : '') +
        ' GROUP BY handle ORDER BY score ' +
        (game === 'sum' ? 'DESC' : 'ASC') +
        ',handle LIMIT 10',
    );
    const rows = (
      await (today ? query.bind(game, day) : query.bind(game)).all()
    ).results;
    return json({ configured: true, local, rows });
  }
  if (
    req.method !== 'POST' ||
    req.headers.get('Origin') !== url.origin ||
    !req.headers.get('Content-Type')?.startsWith('application/json')
  )
    return json({ error: 'Request refused' }, 403);
  if (
    !req.headers.get('Content-Length') ||
    Number(req.headers.get('Content-Length')) > 2048
  )
    return json({ error: 'Invalid submission size' }, 413);
  const body = await req
    .json<{ action?: string; id?: string; proof?: unknown; name?: unknown }>()
    .catch(() => null);
  if (!body) return json({ error: 'Invalid submission' }, 400);
  if (body.action === 'start') {
    const id = crypto.randomUUID();
    await db.batch([
      db
        .prepare(
          'DELETE FROM arcade_rounds WHERE started<? AND published IS NULL',
        )
        .bind(now - 3600000),
      db
        .prepare(
          'INSERT INTO arcade_rounds(id,game,day,started) VALUES (?,?,?,?)',
        )
        .bind(id, game, day, now),
    ]);
    return json({ id, day, local });
  }
  const id = body.id;
  if (typeof id !== 'string' || id.length !== 36)
    return json({ error: 'Invalid round' }, 400);
  if (body.action === 'finish') {
    const row = await db
      .prepare(
        'SELECT game,day,started FROM arcade_rounds WHERE id=? AND game=? AND score IS NULL',
      )
      .bind(id, game)
      .first<Round>();
    const score =
      row && verifyPlay(game, row.day, now - row.started, body.proof);
    if (!score) return json({ error: 'This round cannot be ranked.' }, 422);
    const result = await db
      .prepare('UPDATE arcade_rounds SET score=? WHERE id=? AND score IS NULL')
      .bind(score, id)
      .run();
    if (result.meta.changes === 1) return json({ score });
  }
  if (body.action === 'publish') {
    if (!allowedHandle(body.name))
      return json(
        {
          error:
            'Choose another nickname. Use 3–16 letters, numbers or underscores, starting with a letter.',
        },
        400,
      );
    const result = await db
      .prepare(
        'UPDATE arcade_rounds SET handle=?,published=? WHERE id=? AND game=? AND score IS NOT NULL AND published IS NULL AND started>?',
      )
      .bind(body.name, now, id, game, now - 3600000)
      .run();
    if (result.meta.changes === 1) return json({ published: true });
  }
  return json({ error: 'Round expired or already submitted.' }, 409);
}
