import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { opportunityMigrationSql } from './database-schema.ts';
import { databaseImportSql, prepareDatabaseImport, reconcileRecords } from './database-import.ts';
import { loadSupabaseOpportunityRepository } from '../../lib/opportunities/supabase.ts';

const command = process.argv[2];
const records = JSON.parse(await readFile(process.argv[3] ?? 'data/generated/opportunities.json', 'utf8')).records;
const prepared = prepareDatabaseImport(records);
if (command === 'schema') {
  await mkdir('supabase/migrations', { recursive: true });
  await writeFile('supabase/migrations/20260915000000_opportunities_v1.sql', opportunityMigrationSql());
} else if (command === 'prepare') {
  await mkdir('artifacts/supabase', { recursive: true });
  await writeFile('artifacts/supabase/import.sql', databaseImportSql(records), { mode: 0o600 });
  await writeFile('artifacts/supabase/source-snapshot.json', JSON.stringify(prepared.report, null, 2));
  console.log(JSON.stringify(prepared.report, null, 2));
  console.log('Prepared only. No database connection or mutation. SQL contains private review data; do not publish it.');
} else if (command === 'parity') {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_PUBLISHABLE_KEY) throw new Error('Set the staging URL and publishable key');
  console.log('Read-only target:', new URL(process.env.SUPABASE_URL).origin);
  const target = await loadSupabaseOpportunityRepository({ url: process.env.SUPABASE_URL, publishableKey: process.env.SUPABASE_PUBLISHABLE_KEY });
  console.log(reconcileRecords(prepared.publicRecords, target.listPublic()));
} else {
  throw new Error('Use schema, prepare [review-json], or parity [review-json]. No remote writes are implemented.');
}
