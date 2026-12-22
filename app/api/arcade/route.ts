import { env } from 'cloudflare:workers';
import { handleArcade } from '@/lib/arcade.server';
import schema from '@/lib/arcade.sql?raw';
export const dynamic = 'force-dynamic';
let ready: Promise<unknown> | undefined;
async function route(request: Request) {
  const { ARCADE_DB: db, ARCADE_LIMIT: limit } = env as {
    ARCADE_DB?: D1Database;
    ARCADE_LIMIT?: RateLimit;
  };
  const local = process.env.NODE_ENV === 'development';
  try {
    if (!local && db && request.method === 'POST') {
      if (!limit)
        return Response.json(
          { error: 'Score posting is offline.' },
          { status: 503 },
        );
      const key = request.headers.get('CF-Connecting-IP') ?? 'unknown';
      if (!(await limit.limit({ key })).success)
        return Response.json(
          { error: 'Too many attempts. Wait a minute and try again.' },
          { status: 429 },
        );
    }
    if (local && db) {
      ready ??= db.batch(
        schema
          .split(';')
          .filter((s) => s.trim())
          .map((s) => db.prepare(s)),
      );
      await ready;
    }
    return await handleArcade(request, db, local);
  } catch {
    ready = undefined;
    return Response.json(
      { error: 'Leaderboard unavailable' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
export { route as GET, route as POST };
