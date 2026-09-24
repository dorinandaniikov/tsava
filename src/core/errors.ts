/** Canonical error types for every layer. Depends only on standard JS. */

export const errorCodes = {
  INVALID_DOCUMENT: 'INVALID_DOCUMENT',
  INVALID_FIELD: 'INVALID_FIELD',
  PATH_OUT_OF_SCOPE: 'PATH_OUT_OF_SCOPE',
  IO_FAILURE: 'IO_FAILURE',
  LAYER_VIOLATION: 'LAYER_VIOLATION',
  INVALID_OPTION: 'INVALID_OPTION',
  DUPLICATE_MODULE: 'DUPLICATE_MODULE',
} as const;

export type ErrorCode = (typeof errorCodes)[keyof typeof errorCodes];

export interface TsavaErrorOptions {
  code?: ErrorCode;
  cause?: unknown;
  details?: Record<string, unknown>;
}

export class TsavaError extends Error {
  readonly code: ErrorCode;
  readonly details: Record<string, unknown>;

  constructor(code: ErrorCode, message: string, options: Omit<TsavaErrorOptions, 'code'> = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = 'TsavaError';
    this.code = code;
    this.details = options.details ?? {};
  }
}

export function isTsavaError(value: unknown): value is TsavaError {
  return value instanceof TsavaError;
}

export function toTsavaError(error: unknown, fallbackCode: ErrorCode = 'IO_FAILURE'): TsavaError {
  if (isTsavaError(error)) return error;
  const message = error instanceof Error ? error.message : String(error);
  return new TsavaError(fallbackCode, message, { cause: error });
}
