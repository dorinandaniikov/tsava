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
