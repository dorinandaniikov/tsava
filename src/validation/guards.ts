/** Boundary guards for public entry points: null/empty, ranges, identifiers and payloads. */

import { errorCodes } from '../core/errors/index.ts';
import { ValidationError } from './errors.ts';
import { isSafeModuleId, MODULE_ID_PATTERN } from '../utils/paths.ts';
import { TIMESTAMP_PATTERN } from '../core/parser.ts';

/** Accepted URL schemes for corpus source references. */
export const ALLOWED_URL_PROTOCOLS = ['https:', 'http:'] as const;

/** Accepted identifier format for corpus module ids (bare filename without extension). */
export const MODULE_ID_FORMAT = /^[a-z]{5}-\d{5}$/;

/** Accepted identifier format for user-supplied query prefixes. */
export const PREFIX_FORMAT = /^[a-z]{5}$/;

export function requireNotNull(value: unknown, name: string): void {
  if (value === null || value === undefined) {
    throw new ValidationError(`${name} must not be null or undefined`, {
      code: errorCodes.INVALID_PAYLOAD,
      name,
      value,
      constraint: 'non-null',
    });
  }
}

export function requireNonEmptyText(value: unknown, name: string, maxLength = 4096): string {
  requireNotNull(value, name);
  if (typeof value !== 'string') {
    throw new ValidationError(`${name} must be a string`, {
      code: errorCodes.INVALID_PAYLOAD,
      name,
      value,
      constraint: 'string',
    });
  }
  const trimmed = value.trim();
  if (!trimmed) {
    throw new ValidationError(`${name} must not be empty`, {
      code: errorCodes.INVALID_PAYLOAD,
      name,
      value,
      constraint: 'non-empty',
    });
  }
  if (trimmed.length > maxLength) {
    throw new ValidationError(`${name} exceeds maximum length ${maxLength}`, {
      code: errorCodes.OUT_OF_RANGE,
      name,
      value: trimmed.length,
      constraint: `length <= ${maxLength}`,
    });
  }
  return trimmed;
}

