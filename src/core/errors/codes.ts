/** Canonical error code taxonomy shared by every layer. */

export const errorCodes = {
  INVALID_DOCUMENT: 'INVALID_DOCUMENT',
  INVALID_FIELD: 'INVALID_FIELD',
  PATH_OUT_OF_SCOPE: 'PATH_OUT_OF_SCOPE',
  IO_FAILURE: 'IO_FAILURE',
  LAYER_VIOLATION: 'LAYER_VIOLATION',
  INVALID_OPTION: 'INVALID_OPTION',
  INVALID_PAYLOAD: 'INVALID_PAYLOAD',
  OUT_OF_RANGE: 'OUT_OF_RANGE',
  INVALID_IDENTIFIER: 'INVALID_IDENTIFIER',
  DUPLICATE_KEY: 'DUPLICATE_KEY',
  DUPLICATE_MODULE: 'DUPLICATE_MODULE',
  MISSING_SOURCE: 'MISSING_SOURCE',
  UNEXPECTED_HEADING: 'UNEXPECTED_HEADING',
  INVALID_STATE: 'INVALID_STATE',
  STATE_CONFLICT: 'STATE_CONFLICT',
  PRECONDITION_FAILED: 'PRECONDITION_FAILED',
  ADAPTER_TIMEOUT: 'ADAPTER_TIMEOUT',
  ADAPTER_UNAVAILABLE: 'ADAPTER_UNAVAILABLE',
  ADAPTER_ABORTED: 'ADAPTER_ABORTED',
  MALFORMED_RESOURCE: 'MALFORMED_RESOURCE',
  PARTIAL_WRITE: 'PARTIAL_WRITE',
  REMOTE_FAILURE: 'REMOTE_FAILURE',
} as const;

export type ErrorCode = (typeof errorCodes)[keyof typeof errorCodes];

/** Broad family used by callers to decide how to react to a failure. */
export type ErrorCategory = 'document' | 'input' | 'integrity' | 'system' | 'architecture' | 'state';

export interface ErrorTaxonomyEntry {
  readonly code: ErrorCode;
  readonly category: ErrorCategory;
  readonly retryable: boolean;
  readonly description: string;
}

/** Single source of truth for error codes, their meaning, and retry semantics. */
export const ERROR_TAXONOMY: Readonly<Record<ErrorCode, ErrorTaxonomyEntry>> = {
  INVALID_DOCUMENT: {
    code: 'INVALID_DOCUMENT',
    category: 'document',
    retryable: false,
    description: 'Raw content violates corpus structure (headings, metadata order, statement/source pairing).',
  },
  INVALID_FIELD: {
    code: 'INVALID_FIELD',
    category: 'document',
    retryable: false,
    description: 'A parsed field is empty, malformed, or inconsistent with derived values.',
  },
  MISSING_SOURCE: {
    code: 'MISSING_SOURCE',
    category: 'document',
    retryable: false,
    description: 'A news statement has no associated source reference.',
  },
  UNEXPECTED_HEADING: {
    code: 'UNEXPECTED_HEADING',
    category: 'document',
    retryable: false,
    description: 'A news section heading does not follow the numbered Chinese heading convention.',
  },
  INVALID_OPTION: {
    code: 'INVALID_OPTION',
    category: 'input',
    retryable: false,
    description: 'A caller-supplied option or configuration value is missing or malformed.',
  },
  INVALID_PAYLOAD: {
    code: 'INVALID_PAYLOAD',
    category: 'input',
    retryable: false,
    description: 'An input payload is null, empty, or not a structured object.',
  },
  OUT_OF_RANGE: {
    code: 'OUT_OF_RANGE',
    category: 'input',
    retryable: false,
    description: 'A numeric input is non-finite or outside its accepted inclusive bounds.',
  },
  INVALID_IDENTIFIER: {
    code: 'INVALID_IDENTIFIER',
    category: 'input',
    retryable: false,
    description: 'An identifier fails its required format or contains unsafe characters.',
  },
  DUPLICATE_KEY: {
    code: 'DUPLICATE_KEY',
    category: 'input',
    retryable: false,
    description: 'A collection contains repeated keys where uniqueness is required.',
  },
  PATH_OUT_OF_SCOPE: {
    code: 'PATH_OUT_OF_SCOPE',
    category: 'input',
    retryable: false,
    description: 'A path escapes the configured corpus root or uses an unsafe module id.',
  },
  DUPLICATE_MODULE: {
    code: 'DUPLICATE_MODULE',
    category: 'integrity',
    retryable: false,
    description: 'Two corpus entries resolve to the same module identifier.',
  },
  LAYER_VIOLATION: {
    code: 'LAYER_VIOLATION',
    category: 'architecture',
    retryable: false,
    description: 'A module declares a dependency on its own layer or a higher layer.',
  },
  IO_FAILURE: {
    code: 'IO_FAILURE',
    category: 'system',
    retryable: true,
    description: 'Filesystem access failed while listing, reading, or writing corpus data.',
  },
  INVALID_STATE: {
    code: 'INVALID_STATE',
    category: 'state',
    retryable: false,
    description: 'A transition or command is not defined for the current lifecycle state.',
  },
  STATE_CONFLICT: {
    code: 'STATE_CONFLICT',
    category: 'state',
    retryable: false,
    description: 'A compare-and-swap expected version or active lease does not match the stored state.',
  },
  PRECONDITION_FAILED: {
    code: 'PRECONDITION_FAILED',
    category: 'state',
    retryable: false,
    description: 'A centralized business rule evaluator rejected the transition or payload.',
  },
  ADAPTER_TIMEOUT: {
    code: 'ADAPTER_TIMEOUT',
    category: 'system',
    retryable: true,
    description: 'An external adapter operation exceeded its configured timeout budget.',
  },
  ADAPTER_UNAVAILABLE: {
    code: 'ADAPTER_UNAVAILABLE',
    category: 'system',
    retryable: true,
    description: 'An external dependency or resource could not be reached or opened.',
  },
  ADAPTER_ABORTED: {
    code: 'ADAPTER_ABORTED',
    category: 'system',
    retryable: false,
    description: 'An adapter operation was cancelled through an abort signal.',
  },
  MALFORMED_RESOURCE: {
    code: 'MALFORMED_RESOURCE',
    category: 'document',
    retryable: false,
    description: 'A resource returned by an external adapter is incomplete or malformed.',
  },
  PARTIAL_WRITE: {
    code: 'PARTIAL_WRITE',
    category: 'system',
    retryable: true,
    description: 'A filesystem or remote write stopped before the complete payload was persisted.',
  },
  REMOTE_FAILURE: {
    code: 'REMOTE_FAILURE',
    category: 'system',
    retryable: true,
    description: 'A remote endpoint returned an error response or an invalid payload.',
  },
};

export const ALL_ERROR_CODES: readonly ErrorCode[] = Object.values(errorCodes);

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(ERROR_TAXONOMY, value);
}

export function getErrorTaxonomy(code: ErrorCode): ErrorTaxonomyEntry {
  return ERROR_TAXONOMY[code];
}
