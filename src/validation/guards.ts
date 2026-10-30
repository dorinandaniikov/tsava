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

export function requireObject(value: unknown, name: string): Record<string, unknown> {
  requireNotNull(value, name);
  if (typeof value !== 'object' || Array.isArray(value) || value instanceof Date || value instanceof RegExp) {
    throw new ValidationError(`${name} must be a plain object`, {
      code: errorCodes.INVALID_PAYLOAD,
      name,
      value,
      constraint: 'plain-object',
    });
  }
  return value as Record<string, unknown>;
}

export function requireArray<T = unknown>(value: unknown, name: string, maxLength = 10000): T[] {
  requireNotNull(value, name);
  if (!Array.isArray(value)) {
    throw new ValidationError(`${name} must be an array`, {
      code: errorCodes.INVALID_PAYLOAD,
      name,
      value,
      constraint: 'array',
    });
  }
  if (value.length > maxLength) {
    throw new ValidationError(`${name} exceeds maximum length ${maxLength}`, {
      code: errorCodes.OUT_OF_RANGE,
      name,
      value: value.length,
      constraint: `length <= ${maxLength}`,
    });
  }
  return value as T[];
}

export interface NumberRange {
  min?: number;
  max?: number;
  integer?: boolean;
}

export function requireNumberInRange(
  value: unknown,
  name: string,
  range: NumberRange = {},
): number {
  requireNotNull(value, name);
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ValidationError(`${name} must be a finite number`, {
      code: errorCodes.INVALID_PAYLOAD,
      name,
      value,
      constraint: 'finite-number',
    });
  }
  if (range.integer && !Number.isInteger(value)) {
    throw new ValidationError(`${name} must be an integer`, {
      code: errorCodes.OUT_OF_RANGE,
      name,
      value,
      constraint: 'integer',
    });
  }
  if (range.min !== undefined && value < range.min) {
    throw new ValidationError(`${name} must be >= ${range.min}`, {
      code: errorCodes.OUT_OF_RANGE,
      name,
      value,
      constraint: `>= ${range.min}`,
    });
  }
  if (range.max !== undefined && value > range.max) {
    throw new ValidationError(`${name} must be <= ${range.max}`, {
      code: errorCodes.OUT_OF_RANGE,
      name,
      value,
      constraint: `<= ${range.max}`,
    });
  }
  return value;
}
