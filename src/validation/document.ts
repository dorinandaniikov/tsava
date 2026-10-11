/** Boundary validation for parsed documents and corpora. */

import { TsavaError, errorCodes } from '../core/errors.ts';
import { parseDocument, SOURCE_PREFIX, TIMESTAMP_PATTERN } from '../core/parser.ts';
import type { DocumentRecord, ValidationIssue, ValidationReport } from '../core/types.ts';
import { isSafeModuleId } from '../utils/paths.ts';

const EXPECTED_SECTION_HEADING = /^[一二三四五六七八九十]+、/;

export function validateDocumentRecord(doc: DocumentRecord): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const push = (
    code: ValidationIssue['code'],
    message: string,
    field?: string,
  ): void => {
    issues.push({ moduleId: doc.id, code, message, field });
  };

  if (!isSafeModuleId(doc.filename)) {
    push(errorCodes.INVALID_FIELD, `Invalid filename: ${doc.filename}`, 'filename');
  }
  if (!doc.title.trim()) push(errorCodes.INVALID_FIELD, 'Title is empty', 'title');
  if (!TIMESTAMP_PATTERN.test(doc.updatedAt)) {
    push(errorCodes.INVALID_FIELD, `Invalid updatedAt: ${doc.updatedAt}`, 'updatedAt');
  }
  if (!doc.column.trim()) push(errorCodes.INVALID_FIELD, 'Column is empty', 'column');
  if (!doc.topic.trim()) push(errorCodes.INVALID_FIELD, 'Topic is empty', 'topic');
  if (!doc.summary.trim()) push(errorCodes.INVALID_FIELD, 'Summary is empty', 'summary');
  if (doc.body.length === 0) push(errorCodes.INVALID_FIELD, 'Body has no paragraphs', 'body');
  if (doc.sections.length === 0) {
    push(errorCodes.INVALID_DOCUMENT, 'Document has no news sections', 'sections');
  }

  let countedSources = 0;
  for (const section of doc.sections) {
    if (!EXPECTED_SECTION_HEADING.test(section.heading)) {
      push('UNEXPECTED_HEADING', `Unexpected section heading: ${section.heading}`, 'heading');
    }
    for (const item of section.items) {
      countedSources += 1;
      if (!item.statement.trim()) {
        push(errorCodes.INVALID_FIELD, 'Empty news statement', 'statement');
      }
      if (!item.source) {
        push('MISSING_SOURCE', 'News item has no source reference', 'source');
      } else if (!item.source.url.startsWith('https://') && !item.source.url.startsWith('http://')) {
        push(errorCodes.INVALID_FIELD, `Invalid source URL: ${item.source.url}`, 'source');
      }
    }
  }
  if (countedSources !== doc.sourceCount) {
    push(errorCodes.INVALID_FIELD, `sourceCount mismatch: ${doc.sourceCount} vs ${countedSources}`, 'sourceCount');
  }

  return issues;
}

/**
 * Reparses raw content in strict mode and merges structural issues with
 * record-level checks. Returns a report instead of throwing on bad documents.
 */
export function validateRawDocument(raw: string, filename: string): ValidationReport {
  const issues: ValidationIssue[] = [];
  try {
    const doc = parseDocument(raw, filename);
    issues.push(...validateDocumentRecord(doc));
  } catch (error) {
    const code = error instanceof TsavaError ? error.code : errorCodes.INVALID_DOCUMENT;
    issues.push({
      moduleId: filename.replace(/\.md$/, ''),
      code,
      message: error instanceof Error ? error.message : String(error),
    });
  }
  return {
    checked: 1,
    passed: issues.length === 0,
    failed: issues.length === 0 ? 0 : 1,
    issues,
  };
}

export function mergeValidationReports(reports: readonly ValidationReport[]): ValidationReport {
  const issues = reports.flatMap((report) => report.issues);
  const checked = reports.reduce((total, report) => total + report.checked, 0);
  const failed = reports.reduce((total, report) => total + report.failed, 0);
  return { checked, passed: failed === 0, failed, issues };
}

/** Helper for tests and adapters that need to assert source-pair integrity. */
export function countSourceLines(raw: string): number {
  return raw.split(/\r?\n/).filter((line) => line.trim().startsWith(SOURCE_PREFIX)).length;
}
