/** Pure corpus aggregation and query logic. Depends only on core and utils. */

import { TsavaError, errorCodes } from '../core/errors.ts';
import type {
  DocumentRecord,
  InventorySummary,
  NewsItem,
  SourceRef,
  ValidationIssue,
} from '../core/types.ts';
import { compareModuleIds, parseModuleId } from '../utils/paths.ts';

export interface CorpusQuery {
  prefix?: string;
  updatedAt?: string;
  keyword?: string;
  limit?: number;
  offset?: number;
}

export interface SearchHit {
  moduleId: string;
  heading: string;
  statement: string;
  source: SourceRef | null;
}

