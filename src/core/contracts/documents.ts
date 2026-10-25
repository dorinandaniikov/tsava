/** Document, validation and inventory contracts shared across layers. */

import type { ErrorCode } from '../errors/index.ts';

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
  code: ErrorCode;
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
