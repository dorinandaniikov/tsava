import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { FileCorpusAdapter, validateLoadedDocuments } from '../src/adapters/file-corpus.ts';
import { TsavaError, errorCodes } from '../src/core/errors.ts';
import { makeRawDocument } from './helpers/fixtures.ts';

async function createFixtureDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'tsava-test-'));
  await writeFile(join(dir, 'aczyd-24001.md'), makeRawDocument({ statements: ['AI 算力增长。'] }), 'utf8');
  await writeFile(join(dir, 'ahbyj-49428.md'), makeRawDocument({ statements: ['国产 GPU 适配加快。'] }), 'utf8');
  await writeFile(join(dir, 'notes.txt'), 'ignored', 'utf8');
  return dir;
}

test('FileCorpusAdapter loads, validates and writes inventory', async () => {
  const dir = await createFixtureDir();
  const adapter = new FileCorpusAdapter({ rootDir: dir });
  assert.deepEqual(await adapter.listFilenames(), ['aczyd-24001.md', 'ahbyj-49428.md']);

  const docs = await adapter.loadAll();
  assert.equal(docs.length, 2);
  assert.equal(docs[0].sourceCount, 1);
  assert.equal(validateLoadedDocuments(docs).passed, true);

  const report = await adapter.validateAll();
  assert.equal(report.checked, 2);
  assert.equal(report.passed, true);

  const one = await adapter.loadOne('aczyd-24001.md');
  assert.equal(one.id, 'aczyd-24001');

  const output = join(dir, 'out', 'inventory.json');
  await adapter.writeInventoryJson(output);
  const written = JSON.parse(await readFile(output, 'utf8'));
  assert.equal(written.totalModules, 2);
  assert.equal(written.totalSources, 2);
});

test('FileCorpusAdapter honors limit and rejects invalid options', async () => {
  const dir = await createFixtureDir();
  const limited = new FileCorpusAdapter({ rootDir: dir, limit: 1 });
  assert.equal((await limited.loadAll()).length, 1);
  assert.equal((await limited.validateAll()).checked, 1);

  assert.throws(() => new FileCorpusAdapter({ rootDir: '   ' }), (err: unknown) =>
    err instanceof TsavaError && err.code === errorCodes.INVALID_OPTION);
  assert.throws(() => new FileCorpusAdapter({ rootDir: dir, limit: -1 }), (err: unknown) =>
    err instanceof TsavaError && err.code === errorCodes.INVALID_OPTION);
  await assert.rejects(() => limited.loadOne('../escape.md'), (err: unknown) =>
    err instanceof TsavaError && err.code === errorCodes.INVALID_OPTION);
});
