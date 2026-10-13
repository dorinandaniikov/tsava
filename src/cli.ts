/** CLI entry point for corpus inventory and validation. */

import { FileCorpusAdapter } from './adapters/file-corpus.ts';
import { buildInventorySummary, listDistinctSources, queryDocuments, searchNewsItems } from './domain/corpus.ts';
import { TsavaError } from './core/errors.ts';

export interface CliOutput {
  write(text: string): void;
  error(text: string): void;
}

const defaultOutput: CliOutput = {
  write: (text) => process.stdout.write(`${text}\n`),
  error: (text) => process.stderr.write(`${text}\n`),
};

export function printUsage(out: CliOutput = defaultOutput): void {
  out.write([
    'Usage: node --experimental-strip-types src/cli.ts <command> [options]',
    '',
    'Commands:',
    '  inventory [--root <dir>] [--limit <n>] [--json <path>]',
    '  validate  [--root <dir>] [--limit <n>]',
    '  search    <keyword> [--root <dir>] [--limit <n>]',
    '  sources   [--root <dir>] [--limit <n>]',
    '  registry',
    '  help',
  ].join('\n'));
}
