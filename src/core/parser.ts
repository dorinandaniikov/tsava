/** Pure parser for the AI Builders Digest Markdown corpus. */

import { TsavaError, errorCodes } from './errors/index.ts';
import { requirePositiveInteger } from './config/index.ts';
import type { DocumentRecord, DocumentSection, NewsItem, ParseOptions, SourceRef } from './contracts/index.ts';
import { extractField, splitLines, truncate } from '../utils/text.ts';
import { parseModuleId } from '../utils/paths.ts';
import { shortDigest } from '../utils/digest.ts';

export const SOURCE_PREFIX = '｜来源：';
export const NEWS_DIGEST_HEADING = 'AI Builders Digest 今日热点快报';
export const SECTION_HEADING_PATTERN = /^[一二三四五六七八九十]+、/;
export const TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;

export interface ParseOptions {
  filename: string;
  maxSources?: number;
  strict?: boolean;
}

export class DocumentParser {
  private readonly maxSources: number;
  private readonly strict: boolean;

  constructor(options: { maxSources?: number; strict?: boolean } = {}) {
    this.maxSources = options.maxSources ?? 10000;
    this.strict = options.strict ?? true;
    if (!Number.isInteger(this.maxSources) || this.maxSources <= 0) {
      throw new TsavaError(errorCodes.INVALID_OPTION, 'maxSources must be a positive integer', {
        maxSources: this.maxSources,
      });
    }
  }

  parse(raw: string, options: ParseOptions): DocumentRecord {
    const parts = parseModuleId(options.filename);
    if (!parts) {
      throw new TsavaError(errorCodes.INVALID_DOCUMENT, 'Filename must match aaaaa-00000.md', {
        filename: options.filename,
      });
    }
    if (typeof raw !== 'string' || raw.trim().length === 0) {
      throw new TsavaError(errorCodes.INVALID_DOCUMENT, 'Document content is empty', {
        filename: parts.filename,
      });
    }

    const lines = splitLines(raw);
    const title = lines[0]?.trim() ?? '';
    if (!title) {
      throw new TsavaError(errorCodes.INVALID_FIELD, 'Document title is missing', {
        filename: parts.filename,
        field: 'title',
      });
    }

    const updatedAt = readRequiredField(lines, '更新时间', parts.filename);
    if (!TIMESTAMP_PATTERN.test(updatedAt)) {
      throw new TsavaError(errorCodes.INVALID_FIELD, `Invalid timestamp: ${updatedAt}`, {
        filename: parts.filename,
        field: 'updatedAt',
      });
    }

    const columnLine = readRequiredField(lines, '栏目', parts.filename);
    const columnMatch = /^(.*?)\s+主题：\s*(.*)$/.exec(columnLine);
    if (!columnMatch) {
      throw new TsavaError(errorCodes.INVALID_FIELD, 'Column line must contain a 主题 section', {
        filename: parts.filename,
        field: 'column',
      });
    }

    const summaryIndex = lines.findIndex((line) => line.trim() === '摘要');
    const bodyIndex = lines.findIndex((line) => line.trim() === '正文');
    const digestIndex = lines.findIndex((line) => line.trim() === NEWS_DIGEST_HEADING);
    if (summaryIndex === -1 || bodyIndex <= summaryIndex || digestIndex <= bodyIndex) {
      throw new TsavaError(
        errorCodes.INVALID_DOCUMENT,
        'Document must contain ordered 摘要, 正文 and news digest headings',
        { filename: parts.filename },
      );
    }

    const summary = collectParagraphs(lines.slice(summaryIndex + 1, bodyIndex)).join('\n');
    const body = collectParagraphs(lines.slice(bodyIndex + 1, digestIndex));
    if (!summary || body.length === 0) {
      throw new TsavaError(errorCodes.INVALID_DOCUMENT, 'Summary or body is empty', {
        filename: parts.filename,
      });
    }

    const sections = parseSections(lines.slice(digestIndex + 1), parts.filename, this.maxSources);
    const sourceCount = sections.reduce((total, section) => total + section.items.length, 0);
    if (sections.length === 0) {
      throw new TsavaError(errorCodes.INVALID_DOCUMENT, 'No news sections found', {
        filename: parts.filename,
      });
    }
    if (this.strict && sourceCount === 0) {
      throw new TsavaError(errorCodes.INVALID_DOCUMENT, 'No news items found', {
        filename: parts.filename,
      });
    }

    return {
      id: parts.id,
      filename: parts.filename,
      title,
      updatedAt,
      column: columnMatch[1].trim(),
      topic: columnMatch[2].trim(),
      summary,
      body,
      sections,
      sourceCount,
      digest: shortDigest(raw),
    };
  }
}

export function createDocumentParser(options?: { maxSources?: number; strict?: boolean }): DocumentParser {
  return new DocumentParser(options);
}

export function parseDocument(raw: string, filename: string): DocumentRecord {
  return new DocumentParser().parse(raw, { filename });
}

function readRequiredField(lines: string[], label: string, filename: string): string {
  for (const line of lines.slice(0, 10)) {
    const value = extractField(line, label);
    if (value !== null) return value;
  }
  throw new TsavaError(errorCodes.INVALID_FIELD, `Missing metadata field: ${label}`, {
    filename,
    field: label,
  });
}

function collectParagraphs(lines: string[]): string[] {
  return lines.map((line) => line.trim()).filter((line) => line.length > 0);
}

function parseSections(lines: string[], filename: string, maxSources: number): DocumentSection[] {
  const sections: DocumentSection[] = [];
  let current: DocumentSection | null = null;
  let pendingStatement: string | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (SECTION_HEADING_PATTERN.test(line)) {
      if (pendingStatement !== null) {
        throw new TsavaError(errorCodes.INVALID_DOCUMENT, 'Statement without a following source', {
          filename,
          statement: truncate(pendingStatement, 80),
        });
      }
      current = { heading: line, items: [] };
      sections.push(current);
      continue;
    }

    if (current === null) continue;
    if (line.startsWith(SOURCE_PREFIX)) {
      if (pendingStatement === null) {
        throw new TsavaError(errorCodes.INVALID_DOCUMENT, 'Source line without a statement', {
          filename,
          line: truncate(line, 80),
        });
      }
      if (current.items.length >= maxSources) {
        throw new TsavaError(errorCodes.INVALID_OPTION, 'News item limit exceeded', {
          filename,
          maxSources,
        });
      }
      const url = line.slice(SOURCE_PREFIX.length).trim();
      const source: SourceRef | null = url ? { label: '来源', url } : null;
      const item: NewsItem = { statement: pendingStatement, source };
      current.items.push(item);
      pendingStatement = null;
    } else {
      if (pendingStatement !== null) {
        throw new TsavaError(errorCodes.INVALID_DOCUMENT, 'Consecutive statements without source', {
          filename,
          statement: truncate(pendingStatement, 80),
        });
      }
      pendingStatement = line;
    }
  }

  if (pendingStatement !== null) {
    throw new TsavaError(errorCodes.INVALID_DOCUMENT, 'Trailing statement without a source', {
      filename,
      statement: truncate(pendingStatement, 80),
    });
  }
  return sections;
}
