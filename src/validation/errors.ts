/** Typed validation errors raised at public entry points. */

import { TsavaError, errorCodes, isTsavaError, type ErrorCode } from '../core/errors/index.ts';

export const VALIDATION_ERROR_CODES = [
  errorCodes.INVALID_OPTION,
  errorCodes.INVALID_PAYLOAD,
  errorCodes.OUT_OF_RANGE,
  errorCodes.INVALID_IDENTIFIER,
  errorCodes.DUPLICATE_KEY,
  errorCodes.PATH_OUT_OF_SCOPE,
] as const;

export type ValidationErrorCode = (typeof VALIDATION_ERROR_CODES)[number];

export interface ValidationErrorOptions {
  code?: ValidationErrorCode;
  name?: string;
  field?: string;
  value?: unknown;
  constraint?: string;
  cause?: unknown;
}

/** Error subclass for rejected caller input; always carries an input-category code. */
export class ValidationError extends TsavaError {
  readonly inputName: string;

  constructor(message: string, options: ValidationErrorOptions = {}) {
    const code = options.code ?? errorCodes.INVALID_PAYLOAD;
    const details: Record<string, unknown> = {};
    if (options.name !== undefined) details.name = options.name;
    if (options.field !== undefined) details.field = options.field;
    if (options.value !== undefined) details.value = options.value;
    if (options.constraint !== undefined) details.constraint = options.constraint;
    super(code, message, { cause: options.cause, details });
    this.name = 'ValidationError';
    this.inputName = options.name ?? options.field ?? '<input>';
  }
}

export function isValidationError(value: unknown): value is ValidationError {
  return value instanceof ValidationError;
}

/** Narrow any thrown value to a TypedValidationError without losing TsavaError codes. */
export function asValidationError(error: unknown, fallbackCode: ValidationErrorCode = errorCodes.INVALID_PAYLOAD): ValidationError {
  if (isValidationError(error)) return error;
  if (isTsavaError(error) && (VALIDATION_ERROR_CODES as readonly ErrorCode[]).includes(error.code)) {
    return new ValidationError(error.message, {
      code: error.code as ValidationErrorCode,
      cause: error,
    });
  }
  const message = error instanceof Error ? error.message : String(error);
  return new ValidationError(message, { code: fallbackCode, cause: error });
}
