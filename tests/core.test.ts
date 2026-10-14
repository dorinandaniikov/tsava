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
