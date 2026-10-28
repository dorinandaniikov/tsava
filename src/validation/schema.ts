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
