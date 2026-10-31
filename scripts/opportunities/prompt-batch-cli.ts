import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { opportunityBatchSql, prepareOpportunityBatch } from './prompt-batch.ts';

const [snapshotPath, candidatesPath] = process.argv.slice(2);
if (!snapshotPath || !candidatesPath) throw new Error('Usage: pnpm opportunities:batch <fresh-database-snapshot.json> <candidate-batch.json>. Prepares only; never connects or publishes.');
const snapshot = JSON.parse(await readFile(snapshotPath, 'utf8'));
const candidates = JSON.parse(await readFile(candidatesPath, 'utf8'));
const prepared = prepareOpportunityBatch(snapshot, candidates);
// Exclusive directory prevents overwriting an earlier batch's audit/SQL files.
const directory = resolve('artifacts/opportunity-batches', `${candidates.batchId}-${snapshot.projectId}`);
await mkdir(resolve('artifacts/opportunity-batches'), { recursive: true, mode: 0o700 });
await mkdir(directory, { mode: 0o700 });
await writeFile(join(directory, 'baseline.json'), JSON.stringify(snapshot, null, 2), {mode: 0o600, flag: 'wx'});
await writeFile(join(directory, 'candidates.json'), JSON.stringify(candidates, null, 2), {mode: 0o600, flag: 'wx'});
await writeFile(join(directory, 'report.json'), JSON.stringify(prepared.report, null, 2), {mode: 0o600, flag: 'wx'});
if (prepared.accepted.length) {
  await writeFile(join(directory, 'rehearse.sql'), opportunityBatchSql(prepared), {mode: 0o600, flag: 'wx'});
  await writeFile(join(directory, 'publish.sql'), opportunityBatchSql(prepared, true), {mode: 0o600, flag: 'wx'});
}
console.log(JSON.stringify(prepared.report, null, 2));
console.log(`Prepared ${directory}. Nothing published. The agent must verify/rehearse before executing publish.sql against the named project.`);
