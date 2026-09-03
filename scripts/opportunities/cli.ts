import { resolve } from 'node:path';
import {
  importOpportunitySource,
  writeOpportunityOutputs,
} from './importer.ts';

const [command = 'validate', sourceArgument, ...flags] = process.argv.slice(2);
const source = resolve(
  sourceArgument ?? 'data/source/STEMTRACK_Real_Opportunities_Seed_v1.xlsx',
);
const write = flags.includes('--write');
const outputFlag = flags.find((flag) => flag.startsWith('--output-dir='));
const outputDirectory = outputFlag
  ? outputFlag.slice('--output-dir='.length)
  : 'data/generated';

if (!['validate', 'import'].includes(command)) {
  console.error('Usage: validate|import <source.xlsx|source.csv> [--write] [--output-dir=path]');
  process.exitCode = 2;
} else {
  try {
    const result = await importOpportunitySource(source);
    console.log(
      JSON.stringify(
        {
          source: result.sourceFile,
          sheets: result.sheets,
          counts: result.counts,
          diagnostics: result.diagnostics,
          mode: command === 'import' && write ? 'write' : 'dry-run',
        },
        null,
        2,
      ),
    );
    if (result.counts.errors > 0) process.exitCode = 1;
    else if (command === 'import' && write) {
      await writeOpportunityOutputs(result, outputDirectory);
      console.log(`Generated dataset written to ${resolve(outputDirectory)}.`);
    } else if (command === 'import') {
      console.log('Dry run complete. Pass --write to update generated data.');
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}

