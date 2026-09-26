/** Boundary validation for parsed documents and corpora. */

import { TsavaError, errorCodes } from '../core/errors.ts';
import { parseDocument, SOURCE_PREFIX, TIMESTAMP_PATTERN } from '../core/parser.ts';
import type { DocumentRecord, ValidationIssue, ValidationReport } from '../core/types.ts';
import { isSafeModuleId } from '../utils/paths.ts';

const EXPECTED_SECTION_HEADING = /^[一二三四五六七八九十]+、/;

