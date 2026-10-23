import test from 'node:test';
import assert from 'node:assert/strict';

import { countSourceLines, mergeValidationReports, validateDocumentRecord, validateRawDocument } from '../src/validation/document.ts';
import { makeDocument, makeRawDocument } from './helpers/fixtures.ts';

test('valid document produces an empty issue list', () => {
  assert.deepEqual(validateDocumentRecord(makeDocument()), []);
  assert.equal(countSourceLines(makeRawDocument()), 2);
  const report = validateRawDocument(makeRawDocument(), 'aczyd-24001.md');
  assert.equal(report.passed, true);
  assert.equal(report.failed, 0);
  assert.equal(report.checked, 1);
});

test('validateDocumentRecord catches boundary violations', () => {
  const doc = makeDocument();
  const broken = {
    ...doc,
    title: '  ',
    updatedAt: 'bad-date',
    sourceCount: 99,
    sections: [
      { heading: '无编号', items: [{ statement: '', source: null }] },
    ],
  };
  const issues = validateDocumentRecord(broken);
  const codes = issues.map((issue) => issue.code);
  assert.ok(codes.includes('INVALID_FIELD'));
  assert.ok(codes.includes('MISSING_SOURCE'));
  assert.ok(codes.includes('UNEXPECTED_HEADING'));
});

test('validateRawDocument reports structural errors without throwing', () => {
  const report = validateRawDocument('broken content', 'aczyd-24001.md');
  assert.equal(report.passed, false);
  assert.equal(report.failed, 1);
  assert.equal(report.issues[0].moduleId, 'aczyd-24001');
  const malformedSource = makeRawDocument({ statements: ['测试语句。'] }).replace('https://example.org/news/1', 'ftp://example.org/news/1');
  const urlReport = validateRawDocument(malformedSource, 'aczyd-24001.md');
  assert.equal(urlReport.passed, false);
  assert.equal(urlReport.issues[0].field, 'source');
});

test('mergeValidationReports combines counts and issues', () => {
  const a = validateRawDocument(makeRawDocument(), 'aczyd-24001.md');
  const b = validateRawDocument('broken', 'ahbyj-49428.md');
  const merged = mergeValidationReports([a, b]);
  assert.equal(merged.checked, 2);
  assert.equal(merged.failed, 1);
  assert.equal(merged.passed, false);
  assert.equal(merged.issues.length, 1);
});
