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
