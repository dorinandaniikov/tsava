import test from 'node:test';
import assert from 'node:assert/strict';

import {
  allNewsItems,
  buildInventorySummary,
  detectDuplicateIds,
  listDistinctSources,
  queryDocuments,
  searchNewsItems,
} from '../src/domain/corpus.ts';
import { TsavaError } from '../src/core/errors.ts';
import { makeDocument } from './helpers/fixtures.ts';

const docs = [
  makeDocument('aczyd-24001', ['AI 算力需求增长。', '国产 GPU 生态完善。'], 'https://example.org/a'),
  makeDocument('ahbyj-49428', ['AI 芯片需求保持增长。'], 'https://example.org/b'),
  makeDocument('bjeos-35717', ['数据流通安全性提高。'], 'https://example.org/c'),
];

test('inventory summary aggregates prefixes, timestamps and sources', () => {
  const summary = buildInventorySummary(docs);
  assert.equal(summary.totalModules, 3);
  assert.equal(summary.totalSources, 4);
  assert.deepEqual(summary.byPrefix, { aczyd: 1, ahbyj: 1, bjeos: 1 });
  assert.equal(summary.byUpdatedAt['2026-09-24 11:29'], 3);
  assert.deepEqual(summary.modules.map((doc) => doc.id), ['aczyd-24001', 'ahbyj-49428', 'bjeos-35717']);
});

test('queryDocuments filters, sorts and paginates', () => {
  assert.deepEqual(queryDocuments(docs, { prefix: 'aczyd' }).map((d) => d.id), ['aczyd-24001']);
  assert.deepEqual(queryDocuments(docs, { limit: 2 }).map((d) => d.id), ['aczyd-24001', 'ahbyj-49428']);
  assert.deepEqual(queryDocuments(docs, { offset: 1, limit: 1 }).map((d) => d.id), ['ahbyj-49428']);
  assert.deepEqual(queryDocuments(docs, { keyword: 'GPU' }).map((d) => d.id), ['aczyd-24001']);
  assert.equal(queryDocuments(docs, { keyword: '不存在的关键词' }).length, 0);
  assert.throws(() => queryDocuments(docs, { limit: -1 }), (err: unknown) => err instanceof TsavaError);
  assert.throws(() => queryDocuments(docs, { offset: 1.5 }), (err: unknown) => err instanceof TsavaError);
});
