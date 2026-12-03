/** Structured error type and conversion helpers. */

import { errorCodes, getErrorTaxonomy, isErrorCode, type ErrorCategory, type ErrorCode } from './codes.ts';
import { sanitizeContext, sanitizeText, type SanitizedDiagnostic } from '../../utils/diagnostics/index.ts';
import { AbortError, TimeoutError } from '../../utils/retry/execute.ts';

export interface TsavaErrorOptions {
  code?: ErrorCode;
  cause?: unknown;
  details?: Record<string, unknown>;
}

export class TsavaError extends Error {
  readonly code: ErrorCode;
  readonly details: Record<string, unknown>;

  constructor(code: ErrorCode, message: string, options: Omit<TsavaErrorOptions, 'code'> = {}) {
    super(sanitizeText(message), options.cause === undefined ? undefined : { cause: options.cause });
    this.name = 'TsavaError';
    this.code = code;
    this.details = sanitizeContext(options.details) ?? {};
  }

  /** Category derived from the shared taxonomy. */
  get category(): ErrorCategory {
    return getErrorTaxonomy(this.code).category;
  }

  /** Whether the failure may succeed on a subsequent attempt. */
  get retryable(): boolean {
    return getErrorTaxonomy(this.code).retryable;
  }
}

export function isTsavaError(value: unknown): value is TsavaError {
  return value instanceof TsavaError;
}

/**
 * Codes that identify a specific adapter failure independently of the fallback code.
 * Non-retryable domain/input codes are never inferred from arbitrary external objects.
 */
const SPECIALIZED_CODES: readonly ErrorCode[] = [
  errorCodes.ADAPTER_TIMEOUT,
  errorCodes.ADAPTER_ABORTED,
  errorCodes.REMOTE_FAILURE,
  errorCodes.MALFORMED_RESOURCE,
  errorCodes.PARTIAL_WRITE,
];

function externalErrorCode(error: unknown): ErrorCode | undefined {
  if (error === null || typeof error !== 'object') return undefined;
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' && isErrorCode(code) && SPECIALIZED_CODES.includes(code)
    ? code
    : undefined;
}

export function toTsavaError(error: unknown, fallbackCode: ErrorCode = errorCodes.IO_FAILURE): TsavaError {
  if (isTsavaError(error)) return error;
  if (error instanceof TimeoutError) {
    return new TsavaError(errorCodes.ADAPTER_TIMEOUT, error.message, { cause: error });
  }
  if (error instanceof AbortError) {
    return new TsavaError(errorCodes.ADAPTER_ABORTED, error.message, { cause: error });
  }
  const resolved = externalErrorCode(error) ?? fallbackCode;
  const message = error instanceof Error ? error.message : String(error);
  return new TsavaError(resolved, message, { cause: error });
}

/** Convert any failure into a redacted, structured diagnostic safe for logs and API responses. */
export function toDiagnostic(error: unknown, fallbackCode: ErrorCode = errorCodes.IO_FAILURE): SanitizedDiagnostic {
  const normalized = toTsavaError(error, fallbackCode);
  const details = normalized.details as Record<string, unknown>;
  return sanitizeDiagnostic({
    code: normalized.code,
    message: normalized.message,
    retryable: normalized.retryable,
    context: {
      ...details,
      ...(Object.keys(details).length > 0 ? {} : {}),
    },
    attempts: typeof details.attempts === 'number' ? details.attempts : undefined,
    durationMs: typeof details.durationMs === 'number' ? details.durationMs : undefined,
  });
}

/** Create a typed error while validating the code against the taxonomy. */
export function createError(code: ErrorCode, message: string, options: Omit<TsavaErrorOptions, 'code'> = {}): TsavaError {
  if (!isErrorCode(code)) {
    throw new TsavaError(errorCodes.INVALID_OPTION, `Unknown error code: ${String(code)}`);
  }
  return new TsavaError(code, message, options);
}

/** Stable single-line rendering used by the CLI and log sinks. */
export function formatError(error: unknown): string {
  const normalized = toTsavaError(error);
  return `[${normalized.code}] ${normalized.message}`;
}

export function errorCategoryOf(error: unknown): ErrorCategory {
  return toTsavaError(error).category;
}

export function isRetryableError(error: unknown): boolean {
  return toTsavaError(error).retryable;
}
