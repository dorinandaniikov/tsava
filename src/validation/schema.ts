/** Schema validators for public document, section and query payloads. */

import { errorCodes } from '../core/errors/index.ts';
import type { CorpusQuery, DocumentRecord, DocumentSection, NewsItem, SourceRef } from '../core/contracts/index.ts';
import {
  assertUniqueKeys,
  requireArray,
  requireHttpUrl,
  requireModuleFilename,
  requireNonEmptyText,
  requireNumberInRange,
  requireObject,
  requireTimestamp,
} from './guards.ts';
import { ValidationError } from './errors.ts';

export interface SourceRefInput {
  label: string;
  url: string;
}

export interface NewsItemInput {
  statement: string;
  source: SourceRefInput | null;
}

export interface DocumentSectionInput {
  heading: string;
  items: NewsItemInput[];
}

export interface DocumentRecordInput {
  id: string;
  filename: string;
  title: string;
  updatedAt: string;
  column: string;
  topic: string;
  summary: string;
  body: string[];
  sections: DocumentSectionInput[];
  sourceCount: number;
  digest: string;
}

export const MAX_BODY_PARAGRAPHS = 10000;
export const MAX_SECTIONS = 1000;
export const MAX_NEWS_ITEMS = 10000;

export function validateSourceRef(value: unknown, name = 'source'): SourceRef {
  if (value === null) {
    throw new ValidationError(`${name} must be an object or null`, {
      code: errorCodes.INVALID_PAYLOAD,
      name,
      value,
    });
  }
  const raw = requireObject(value, name);
  return {
    label: requireNonEmptyText(raw.label, `${name}.label`, 256),
    url: requireHttpUrl(raw.url, `${name}.url`),
  };
}

export function validateNewsItem(value: unknown, name = 'item'): NewsItem {
  const raw = requireObject(value, name);
  const source = raw.source === undefined ? null : validateSourceRef(raw.source, `${name}.source`);
  return {
    statement: requireNonEmptyText(raw.statement, `${name}.statement`, 8192),
    source,
  };
}

export function validateDocumentSection(value: unknown, name = 'section'): DocumentSection {
  const raw = requireObject(value, name);
  const items = requireArray<unknown>(raw.items, `${name}.items`, MAX_NEWS_ITEMS).map((item, index) =>
    validateNewsItem(item, `${name}.items[${index}]`),
  );
  return {
    heading: requireNonEmptyText(raw.heading, `${name}.heading`, 256),
    items,
  };
}

/** Validate and normalize a full DocumentRecord payload without silent coercion. */
export function validateDocumentPayload(value: unknown, name = 'document'): DocumentRecord {
  const raw = requireObject(value, name);
  const filename = requireModuleFilename(raw.filename, `${name}.filename`);
  const id = requireNonEmptyText(raw.id, `${name}.id`, 64);
  if (id !== filename.slice(0, -3)) {
    throw new ValidationError(`${name}.id must match the filename stem`, {
      code: errorCodes.INVALID_IDENTIFIER,
      name: `${name}.id`,
      value: id,
      constraint: `expected ${filename.slice(0, -3)}`,
    });
  }
  const body = requireArray<unknown>(raw.body, `${name}.body`, MAX_BODY_PARAGRAPHS).map((paragraph, index) =>
    requireNonEmptyText(paragraph, `${name}.body[${index}]`, 8192),
  );
  if (body.length === 0) {
    throw new ValidationError(`${name}.body must not be empty`, {
      code: errorCodes.INVALID_PAYLOAD,
      name: `${name}.body`,
      constraint: 'non-empty-array',
    });
  }
  const sections = requireArray<unknown>(raw.sections, `${name}.sections`, MAX_SECTIONS).map((section, index) =>
    validateDocumentSection(section, `${name}.sections[${index}]`),
  );
  if (sections.length === 0) {
    throw new ValidationError(`${name}.sections must not be empty`, {
      code: errorCodes.INVALID_PAYLOAD,
      name: `${name}.sections`,
      constraint: 'non-empty-array',
    });
  }
  const sourceCount = requireNumberInRange(raw.sourceCount, `${name}.sourceCount`, {
    min: 0,
    max: MAX_NEWS_ITEMS,
    integer: true,
  });
  const actualCount = sections.reduce((total, section) => total + section.items.length, 0);
  if (sourceCount !== actualCount) {
    throw new ValidationError(`${name}.sourceCount does not match section items`, {
      code: errorCodes.INVALID_PAYLOAD,
      name: `${name}.sourceCount`,
      value: sourceCount,
      constraint: `expected ${actualCount}`,
    });
  }
  return {
    id,
    filename,
    title: requireNonEmptyText(raw.title, `${name}.title`, 1024),
    updatedAt: requireTimestamp(raw.updatedAt, `${name}.updatedAt`),
    column: requireNonEmptyText(raw.column, `${name}.column`, 256),
    topic: requireNonEmptyText(raw.topic, `${name}.topic`, 1024),
    summary: requireNonEmptyText(raw.summary, `${name}.summary`, 8192),
    body,
    sections,
    sourceCount,
    digest: requireNonEmptyText(raw.digest, `${name}.digest`, 64),
  };
}
