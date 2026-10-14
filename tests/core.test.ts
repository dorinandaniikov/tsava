import test from 'node:test';
import assert from 'node:assert/strict';

import { TsavaError, errorCodes, isTsavaError, toTsavaError } from '../src/core/errors.ts';
import {
  ALLOWED_LAYER_DEPENDENCIES,
  MODULE_REGISTRY,
  assertDependencyAllowed,
  getModuleDescriptor,
  isDependencyAllowed,
  listRegistryByLayer,
  validateModuleDescriptor,
} from '../src/core/registry.ts';
import { createDocumentParser, parseDocument } from '../src/core/parser.ts';
import { LAYER_ORDER } from '../src/core/types.ts';
import { makeRawDocument } from './helpers/fixtures.ts';

test('error helpers preserve codes and causes', () => {
  const cause = new Error('disk full');
  const err = new TsavaError(errorCodes.IO_FAILURE, 'read failed', { cause, details: { path: 'x' } });
  assert.equal(isTsavaError(err), true);
  assert.equal(err.code, 'IO_FAILURE');
  assert.equal(err.cause, cause);
  assert.deepEqual(err.details, { path: 'x' });
  assert.equal(toTsavaError(err), err);
  assert.equal(toTsavaError(cause).message, 'disk full');
  assert.equal(toTsavaError('boom').code, 'IO_FAILURE');
});

test('layer dependency boundaries forbid upward and same-layer imports', () => {
  for (const layer of LAYER_ORDER) {
    assert.equal(isDependencyAllowed(layer, layer), false);
    assert.throws(() => assertDependencyAllowed(layer, layer), (err: unknown) =>
      isTsavaError(err) && err.code === 'LAYER_VIOLATION');
  }
  assert.equal(isDependencyAllowed('adapters', 'utils'), true);
  assert.equal(isDependencyAllowed('utils', 'core'), false);
  assert.equal(isDependencyAllowed('domain', 'adapters'), false);
  assert.deepEqual(ALLOWED_LAYER_DEPENDENCIES.utils, []);
  for (const descriptor of MODULE_REGISTRY) {
    assert.doesNotThrow(() => validateModuleDescriptor(descriptor));
  }
  assert.equal(listRegistryByLayer('core').length, 5);
  assert.equal(getModuleDescriptor('domain/corpus')?.layer, 'domain');
  assert.equal(getModuleDescriptor('missing'), undefined);
});

test('parser extracts metadata, body and source pairs', () => {
  const doc = parseDocument(makeRawDocument(), 'aczyd-24001.md');
  assert.equal(doc.id, 'aczyd-24001');
  assert.equal(doc.title, '2026 中国国际数字贸易博览会：创新驱动数实融合');
  assert.equal(doc.updatedAt, '2026-09-24 11:29');
  assert.equal(doc.column, 'AI Builders Digest');
  assert.equal(doc.topic, '数字经济赋能开放合作新未来');
  assert.match(doc.summary, /数字孪生/);
  assert.equal(doc.body.length, 1);
  assert.equal(doc.sections.length, 1);
  assert.equal(doc.sections[0].heading, '一、国内时政');
  assert.equal(doc.sourceCount, 2);
  assert.equal(doc.sections[0].items[0].source?.url, 'https://example.org/news/1');
  assert.equal(doc.digest.length, 12);
});

test('parser rejects invalid inputs with structured errors', () => {
  assert.throws(() => parseDocument('', 'aczyd-24001.md'), (err: unknown) =>
    isTsavaError(err) && err.code === 'INVALID_DOCUMENT');
  assert.throws(() => parseDocument(makeRawDocument(), 'bad.md'), (err: unknown) =>
    isTsavaError(err) && err.code === 'INVALID_DOCUMENT');
  assert.throws(() => parseDocument(makeRawDocument({ updatedAt: '2026/09/24' }), 'aczyd-24001.md'), (err: unknown) =>
    isTsavaError(err) && err.code === 'INVALID_FIELD');
  assert.throws(() => parseDocument(makeRawDocument({ topic: '' }).replace('主题：', '主题： '), 'aczyd-24001.md'), (err: unknown) =>
    isTsavaError(err) && err.code === 'INVALID_FIELD');
  assert.throws(() => parseDocument(makeRawDocument({ statements: ['孤立语句。'] }), 'aczyd-24001.md'), (err: unknown) =>
    isTsavaError(err) && err.code === 'INVALID_DOCUMENT');
  assert.throws(() => new createDocumentParser({ maxSources: 0 }), (err: unknown) =>
    isTsavaError(err) && err.code === 'INVALID_OPTION');
  assert.doesNotThrow(() => createDocumentParser({ maxSources: 1 }).parse(makeRawDocument(), { filename: 'aczyd-24001.md' }));
  assert.throws(
    () => createDocumentParser({ maxSources: 1 }).parse(makeRawDocument(), { filename: 'aczyd-24001.md' }),
    (err: unknown) => isTsavaError(err) && err.code === 'INVALID_OPTION',
  );
});
