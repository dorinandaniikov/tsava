/** Canonical error code taxonomy shared by every layer. */

export const errorCodes = {
  INVALID_DOCUMENT: 'INVALID_DOCUMENT',
  INVALID_FIELD: 'INVALID_FIELD',
  PATH_OUT_OF_SCOPE: 'PATH_OUT_OF_SCOPE',
  IO_FAILURE: 'IO_FAILURE',
  LAYER_VIOLATION: 'LAYER_VIOLATION',
  INVALID_OPTION: 'INVALID_OPTION',
  DUPLICATE_MODULE: 'DUPLICATE_MODULE',
  MISSING_SOURCE: 'MISSING_SOURCE',
  UNEXPECTED_HEADING: 'UNEXPECTED_HEADING',
} as const;

export type ErrorCode = (typeof errorCodes)[keyof typeof errorCodes];

/** Broad family used by callers to decide how to react to a failure. */
export type ErrorCategory = 'document' | 'input' | 'integrity' | 'system' | 'architecture';

export interface ErrorTaxonomyEntry {
  readonly code: ErrorCode;
  readonly category: ErrorCategory;
  readonly retryable: boolean;
  readonly description: string;
}

/** Single source of truth for error codes, their meaning, and retry semantics. */
