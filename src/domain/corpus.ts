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

export function queryDocuments(documents: readonly DocumentRecord[], query: CorpusQuery = {}): DocumentRecord[] {
  const limit = query.limit;
  const offset = query.offset ?? 0;
  if (limit !== undefined && (!Number.isInteger(limit) || limit < 0)) {
    throw new TsavaError(errorCodes.INVALID_OPTION, 'limit must be a non-negative integer', { limit });
  }
  if (!Number.isInteger(offset) || offset < 0) {
    throw new TsavaError(errorCodes.INVALID_OPTION, 'offset must be a non-negative integer', { offset });
  }

  const keyword = query.keyword?.trim().toLowerCase() ?? '';
  const filtered = documents.filter((doc) => {
    if (query.prefix && parseModuleId(doc.filename)?.prefix !== query.prefix) return false;
    if (query.updatedAt && doc.updatedAt !== query.updatedAt) return false;
    if (keyword && !`${doc.title} ${doc.summary} ${doc.topic}`.toLowerCase().includes(keyword)) {
      return false;
    }
    return true;
  });

  const sorted = sortDocuments(filtered);
  return limit === undefined ? sorted.slice(offset) : sorted.slice(offset, offset + limit);
}

export function searchNewsItems(documents: readonly DocumentRecord[], keyword: string, limit = 50): SearchHit[] {
  const needle = keyword.trim().toLowerCase();
  if (!needle) return [];
  if (!Number.isInteger(limit) || limit < 0) {
    throw new TsavaError(errorCodes.INVALID_OPTION, 'limit must be a non-negative integer', { limit });
  }

  const hits: SearchHit[] = [];
  for (const doc of sortDocuments(documents)) {
    for (const section of doc.sections) {
      for (const item of section.items) {
        if (item.statement.toLowerCase().includes(needle)) {
          hits.push({
            moduleId: doc.id,
            heading: section.heading,
            statement: item.statement,
            source: item.source,
          });
          if (hits.length >= limit) return hits;
        }
      }
    }
  }
  return hits;
}

export function listDistinctSources(documents: readonly DocumentRecord[]): string[] {
  const urls = new Set<string>();
  for (const doc of documents) {
    for (const section of doc.sections) {
      for (const item of section.items) {
        if (item.source?.url) urls.add(item.source.url);
      }
    }
  }
  return [...urls].sort();
}

export function allNewsItems(documents: readonly DocumentRecord[]): Iterable<NewsItem> {
  return documents.flatMap((doc) => doc.sections.flatMap((section) => section.items));
}

export function detectDuplicateIds(documents: readonly DocumentRecord[]): ValidationIssue[] {
  const seen = new Set<string>();
  const issues: ValidationIssue[] = [];
  for (const doc of documents) {
    if (seen.has(doc.id)) {
      issues.push({
        moduleId: doc.id,
        code: 'DUPLICATE_MODULE',
        message: `Duplicate module id: ${doc.id}`,
        field: 'id',
      });
    }
    seen.add(doc.id);
  }
  return issues;
}
