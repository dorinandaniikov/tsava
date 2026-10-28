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

