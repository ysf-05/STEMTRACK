import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { databaseImportSql, prepareDatabaseImport } from '../scripts/opportunities/database-import.ts';

export const review = JSON.parse(await readFile(new URL('../data/generated/opportunities.json', import.meta.url), 'utf8')).records;
export const prepared = prepareDatabaseImport(review);
export async function database() {
  const db = new PGlite();
  // Supabase creates these roles; emulate only their PostgreSQL permissions locally.
  await db.exec('create role anon; create role authenticated; create role service_role bypassrls; grant usage on schema public to anon, authenticated;');
  await db.exec(await readFile(new URL('../supabase/migrations/20260915000000_opportunities_v1.sql', import.meta.url), 'utf8'));
  await db.exec(databaseImportSql(review));
  return db;
}
export async function asRole(db, role, callback) {
  await db.exec(`set role ${role}`);
  try { return await callback(); } finally { await db.exec('reset role'); }
}
export async function publicSnapshot(db) {
  return asRole(db, 'anon', async () => (await db.query('select public.stemtrack_public_opportunities() as records')).rows[0].records);
}
export async function upsert(db, record, position = 0) {
  const { rows } = prepareDatabaseImport([record]);
  await db.query('insert into private.opportunity_reviews(record, public_record, position) values ($1,$2,$3) on conflict(id) do update set record=excluded.record, public_record=excluded.public_record, position=excluded.position', [rows[0].record, rows[0].public_record, position]);
}
