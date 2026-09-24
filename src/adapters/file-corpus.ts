/** Filesystem adapter for loading and validating the Markdown corpus. */

import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { TsavaError, errorCodes, toTsavaError } from '../core/errors.ts';
import { createDocumentParser } from '../core/parser.ts';
import type { CorpusOptions, DocumentRecord, ValidationReport } from '../core/types.ts';
import { buildInventorySummary, detectDuplicateIds } from '../domain/corpus.ts';
import { mergeValidationReports, validateDocumentRecord, validateRawDocument } from '../validation/document.ts';
import { compareModuleIds, isSafeModuleId } from '../utils/paths.ts';

