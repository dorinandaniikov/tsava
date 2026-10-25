/** Option and query contracts shared between the CLI, domain and adapters. */

import type { SourceRef } from './documents.ts';
import type { LogLevel } from '../logging/logger.ts';

export interface CorpusOptions {
  rootDir: string;
  pattern?: RegExp;
  limit?: number;
  logLevel?: LogLevel;
  strict?: boolean;
}

export interface ParseOptions {
  filename: string;
  maxSources?: number;
  strict?: boolean;
}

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

export interface CliOutput {
  write(text: string): void;
  error(text: string): void;
}
