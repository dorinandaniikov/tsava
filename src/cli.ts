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

export async function runCli(argv: readonly string[], out: CliOutput = defaultOutput): Promise<number> {
  const [command = 'help', ...rest] = argv;
  const options = parseArgs(rest);
  const root = options.root ?? '.';
  const limit = options.limit === undefined ? undefined : Number(options.limit);

  try {
    switch (command) {
      case 'help':
      case '--help':
      case '-h':
        printUsage(out);
        return 0;
      case 'registry': {
        const { MODULE_REGISTRY } = await import('./core/registry.ts');
        out.write(JSON.stringify(MODULE_REGISTRY.map(({ id, layer, path, dependsOn }) => ({ id, layer, path, dependsOn })), null, 2));
        return 0;
      }
      case 'inventory': {
        const adapter = new FileCorpusAdapter({ rootDir: root, limit });
        const docs = await adapter.loadAll();
        const summary = buildInventorySummary(docs);
        const { modules, ...stats } = summary;
        if (options.json) {
          const target = await adapter.writeInventoryJson(options.json);
          out.write(`Wrote ${modules.length} module inventory records to ${target}`);
        } else {
          out.write(JSON.stringify({ ...stats, moduleIds: modules.map((doc) => doc.id) }, null, 2));
        }
        return 0;
      }
      case 'validate': {
        const adapter = new FileCorpusAdapter({ rootDir: root, limit });
        const report = await adapter.validateAll();
        out.write(JSON.stringify({ checked: report.checked, passed: report.passed, failed: report.failed, issues: report.issues.slice(0, 20) }, null, 2));
        return report.passed ? 0 : 1;
      }
      case 'search': {
        const keyword = options.keyword ?? rest.find((arg) => !arg.startsWith('--'));
        if (!keyword) {
          out.error('search requires a keyword');
          return 2;
        }
        const adapter = new FileCorpusAdapter({ rootDir: root, limit });
        const docs = await adapter.loadAll();
        out.write(JSON.stringify(searchNewsItems(docs, keyword, 20), null, 2));
        return 0;
      }
      case 'sources': {
        const adapter = new FileCorpusAdapter({ rootDir: root, limit });
        const docs = await adapter.loadAll();
        const urls = listDistinctSources(docs);
        out.write(`${urls.length} distinct source URLs`);
        return 0;
      }
      case 'query': {
        const adapter = new FileCorpusAdapter({ rootDir: root, limit });
        const docs = await adapter.loadAll();
        const result = queryDocuments(docs, {
          prefix: options.prefix,
          updatedAt: options.updatedAt,
          keyword: options.keyword,
        });
        out.write(JSON.stringify(result.map((doc) => doc.id), null, 2));
        return 0;
      }
      default:
        out.error(`Unknown command: ${command}`);
        printUsage(out);
        return 2;
    }
  } catch (error) {
    const message = error instanceof TsavaError ? `[${error.code}] ${error.message}` : String(error);
    out.error(message);
    return 1;
  }
}

function parseArgs(args: readonly string[]): Record<string, string | undefined> {
  const options: Record<string, string | undefined> = {};
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (!arg.startsWith('--')) continue;
    const [name, inlineValue] = arg.slice(2).split('=');
    if (inlineValue !== undefined) {
      options[name] = inlineValue;
    } else if (i + 1 < args.length && !args[i + 1].startsWith('--')) {
      options[name] = args[i + 1];
      i += 1;
    } else {
      options[name] = 'true';
    }
  }
  return options;
}

if (process.argv[1] && /(?:^|[\\/])cli\.ts$/.test(process.argv[1])) {
  runCli(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
