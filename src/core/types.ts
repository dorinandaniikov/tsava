/** Shared contracts for all layers. Depends on core/errors only. */

import type { ErrorCode } from './errors.ts';

export const LAYER_ORDER = ['utils', 'core', 'domain', 'validation', 'adapters'] as const;

export type LayerName = (typeof LAYER_ORDER)[number];

export interface ModuleDescriptor {
  id: string;
  layer: LayerName;
  path: string;
  description: string;
  dependsOn: readonly LayerName[];
}

export type Result<T, E = import('./errors.ts').TsavaError> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export interface SourceRef {
  label: string;
  url: string;
}

export interface NewsItem {
  statement: string;
  source: SourceRef | null;
}

export interface DocumentSection {
  heading: string;
  items: NewsItem[];
}

export interface DocumentRecord {
  id: string;
  filename: string;
  title: string;
  updatedAt: string;
  column: string;
  topic: string;
  summary: string;
  body: string[];
  sections: DocumentSection[];
  sourceCount: number;
  digest: string;
}

export interface ValidationIssue {
  moduleId: string;
  code: ErrorCode | 'MISSING_SOURCE' | 'UNEXPECTED_HEADING';
  message: string;
  field?: string;
}

export interface ValidationReport {
  checked: number;
  passed: number;
  failed: number;
  issues: ValidationIssue[];
}

export interface InventorySummary {
  totalModules: number;
  byPrefix: Record<string, number>;
  byUpdatedAt: Record<string, number>;
  totalSources: number;
  modules: DocumentRecord[];
}

export interface CorpusOptions {
  rootDir: string;
  pattern?: RegExp;
  limit?: number;
}

export interface PipelineStageContext {
  stage: string;
  index: number;
}
