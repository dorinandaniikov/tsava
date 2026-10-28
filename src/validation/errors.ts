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
