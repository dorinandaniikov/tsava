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

export function sortDocuments(documents: readonly DocumentRecord[]): DocumentRecord[] {
  return [...documents].sort((a, b) => compareModuleIds(a.filename, b.filename));
}

export function buildInventorySummary(documents: readonly DocumentRecord[]): InventorySummary {
  const byPrefix: Record<string, number> = {};
  const byUpdatedAt: Record<string, number> = {};
  let totalSources = 0;

  for (const doc of documents) {
    const parts = parseModuleId(doc.filename);
    const prefix = parts?.prefix ?? 'unknown';
    byPrefix[prefix] = (byPrefix[prefix] ?? 0) + 1;
    byUpdatedAt[doc.updatedAt] = (byUpdatedAt[doc.updatedAt] ?? 0) + 1;
    totalSources += doc.sourceCount;
  }

  return {
    totalModules: documents.length,
    byPrefix,
    byUpdatedAt,
    totalSources,
    modules: sortDocuments(documents),
  };
}

