// Local PostgreSQL-backed Data API test double. NOT a hosted Supabase/PostgREST service.
// It deliberately exercises the production HTTP adapter and actual PostgreSQL RLS.
import { createServer } from 'node:http';
import { database, publicSnapshot, review, upsert } from './supabase-support.mjs';
const db = await database();
let fail = false;
let publicReads = 0;
const server = createServer(async (req, res) => {
  try {
    res.setHeader('Content-Type','application/json');
    if (req.url === '/health') return res.end(JSON.stringify({kind:'local-postgresql-test-double',public:(await publicSnapshot(db)).length,publicReads}));
    if (req.url === '/_test/fail' && req.method==='POST') {fail=true;return res.end('{}');}
    if (req.url === '/_test/restore' && req.method==='POST') {fail=false;await upsert(db,review[0]);return res.end('{}');}
    if (req.url === '/_test/withdraw' && req.method==='POST') {await upsert(db,{...review[0],publish:false,reviewStatus:'Hold'});return res.end('{}');}
    if (req.url === '/_test/edit' && req.method==='POST') {await upsert(db,{...review[0],summary:'Local database freshness probe.'});return res.end('{}');}
    if (req.url !== '/rest/v1/rpc/stemtrack_public_opportunities' || req.method!=='POST') {res.statusCode=404;return res.end('{}');}
    if(req.headers.apikey!=='sb_publishable_local_postgres_test'){res.statusCode=401;return res.end('{}');}
    if(fail){res.statusCode=503;return res.end('{}');}
    publicReads++;
    res.end(JSON.stringify(await publicSnapshot(db)));
  } catch {res.statusCode=500;res.end('{"error":"Local test database failure"}');}
});
server.listen(55431,'127.0.0.1',()=>console.log('Local PostgreSQL Data API test double at http://127.0.0.1:55431; 31 review / 30 public.'));
process.on('SIGINT',()=>server.close(async()=>{await db.close();process.exit(0);}));
