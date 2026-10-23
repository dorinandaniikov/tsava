import test from 'node:test';
import assert from 'node:assert/strict';

import {
  compactWhitespace,
  countOccurrences,
  extractField,
  normalizeLineEndings,
  splitLines,
  stripBom,
  truncate,
} from '../src/utils/text.ts';
import { compareModuleIds, isSafeModuleId, parseModuleId } from '../src/utils/paths.ts';
import { sha256Hex, shortDigest } from '../src/utils/digest.ts';

test('text helpers normalize line endings and BOM', () => {
  assert.equal(normalizeLineEndings('a\r\nb\rc'), 'a\nb\nc');
  assert.equal(stripBom('\ufeffhello'), 'hello');
  assert.equal(stripBom('hello'), 'hello');
  assert.deepEqual(splitLines('\ufeffa\r\nb\n'), ['a', 'b', '']);
  assert.equal(compactWhitespace('  a\t\n  b  '), 'a b');
  assert.equal(countOccurrences('｜来源：a ｜来源：b', '｜来源：'), 2);
  assert.equal(countOccurrences('abc', ''), 0);
  assert.equal(truncate('abcdef', 3), 'abc');
  assert.equal(truncate('ab', 3), 'ab');
  assert.equal(truncate('abc', -1), '');
});

test('extractField handles full-width and ASCII separators', () => {
  assert.equal(extractField('更新时间：2026-09-24 11:29', '更新时间'), '2026-09-24 11:29');
  assert.equal(extractField('栏目: AI Builders Digest', '栏目'), 'AI Builders Digest');
  assert.equal(extractField('更新时间 2026-09-24', '更新时间'), '2026-09-24');
  assert.equal(extractField('更新时间戳：x', '更新时间'), null);
  assert.equal(extractField('摘要', '摘要'), '');
});

test('module id parsing and ordering reject unsafe names', () => {
  assert.deepEqual(parseModuleId('aczyd-24001.md'), {
    id: 'aczyd-24001',
    prefix: 'aczyd',
    serial: '24001',
    filename: 'aczyd-24001.md',
  });
  assert.equal(parseModuleId('src/aczyd-24001.md')?.id, 'aczyd-24001');
  assert.equal(parseModuleId('ACZYD-24001.md'), null);
  assert.equal(parseModuleId('a-1.md'), null);
  assert.equal(isSafeModuleId('aczyd-24001.md'), true);
  assert.equal(isSafeModuleId('../aczyd-24001.md'), false);
  assert.equal(isSafeModuleId('aCzyd-24001.md'), false);
  assert.ok(compareModuleIds('aczyd-24001.md', 'ahbyj-49428.md') < 0);
  assert.ok(compareModuleIds('aczyd-24001.md', 'aczyd-24002.md') < 0);
  assert.equal(compareModuleIds('aczyd-24001.md', 'aczyd-24001.md'), 0);
});

test('digest helpers are stable and bounded', () => {
  assert.equal(sha256Hex('tsava'), sha256Hex('tsava'));
  assert.notEqual(sha256Hex('tsava'), sha256Hex('Tsava'));
  assert.equal(shortDigest('tsava').length, 12);
  assert.equal(shortDigest('tsava', 200).length, 64);
  assert.equal(shortDigest('tsava', 0).length, 1);
});
