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

/** Convert CLI/config string numbers explicitly instead of silently coercing invalid text. */
export function parseBoundedInteger(
  value: unknown,
  name: string,
  range: NumberRange = {},
): number {
  requireNotNull(value, name);
  let parsed: number;
  if (typeof value === 'number') {
    parsed = value;
  } else if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!/^[+-]?\d+$/.test(trimmed)) {
      throw new ValidationError(`${name} must be an integer string`, {
        code: errorCodes.INVALID_PAYLOAD,
        name,
        value,
        constraint: 'integer-string',
      });
    }
    parsed = Number(trimmed);
  } else {
    throw new ValidationError(`${name} must be an integer`, {
      code: errorCodes.INVALID_PAYLOAD,
      name,
      value,
      constraint: 'integer',
    });
  }
  return requireNumberInRange(parsed, name, { ...range, integer: true });
}

export function requireModuleId(value: unknown, name = 'moduleId'): string {
  const id = requireNonEmptyText(value, name, 64);
  if (!MODULE_ID_FORMAT.test(id)) {
    throw new ValidationError(`${name} must match ${MODULE_ID_FORMAT.source}`, {
      code: errorCodes.INVALID_IDENTIFIER,
      name,
      value,
      constraint: MODULE_ID_FORMAT.source,
    });
  }
  return id;
}

export function requireModuleFilename(value: unknown, name = 'filename'): string {
  const filename = requireNonEmptyText(value, name, 64);
  if (!isSafeModuleId(filename)) {
    throw new ValidationError(`${name} must match ${MODULE_ID_PATTERN.source}`, {
      code: errorCodes.INVALID_IDENTIFIER,
      name,
      value,
      constraint: MODULE_ID_PATTERN.source,
    });
  }
  return filename;
}

export function requirePrefix(value: unknown, name = 'prefix'): string {
  const prefix = requireNonEmptyText(value, name, 5);
  if (!PREFIX_FORMAT.test(prefix)) {
    throw new ValidationError(`${name} must match ${PREFIX_FORMAT.source}`, {
      code: errorCodes.INVALID_IDENTIFIER,
      name,
      value,
      constraint: PREFIX_FORMAT.source,
    });
  }
  return prefix;
}

export function requireTimestamp(value: unknown, name = 'updatedAt'): string {
  const stamp = requireNonEmptyText(value, name, 32);
  if (!TIMESTAMP_PATTERN.test(stamp)) {
    throw new ValidationError(`${name} must match YYYY-MM-DD HH:mm`, {
      code: errorCodes.INVALID_IDENTIFIER,
      name,
      value,
      constraint: TIMESTAMP_PATTERN.source,
    });
  }
  const [date, time] = stamp.split(' ');
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const calendar = new Date(Date.UTC(year, month - 1, day, hour, minute));
  const valid =
    calendar.getUTCFullYear() === year &&
    calendar.getUTCMonth() === month - 1 &&
    calendar.getUTCDate() === day &&
    calendar.getUTCHours() === hour &&
    calendar.getUTCMinutes() === minute;
  if (!valid) {
    throw new ValidationError(`${name} is not a valid calendar timestamp`, {
      code: errorCodes.INVALID_IDENTIFIER,
      name,
      value,
      constraint: 'valid-calendar-date',
    });
  }
  return stamp;
}

export function requireHttpUrl(value: unknown, name = 'url'): string {
  const urlText = requireNonEmptyText(value, name, 2048);
  let parsed: URL;
  try {
    parsed = new URL(urlText);
  } catch (cause) {
    throw new ValidationError(`${name} must be a valid URL`, {
      code: errorCodes.INVALID_IDENTIFIER,
      name,
      value,
      cause,
    });
  }
  if (!(ALLOWED_URL_PROTOCOLS as readonly string[]).includes(parsed.protocol) || !parsed.hostname) {
    throw new ValidationError(`${name} must use http:// or https:// with a host`, {
      code: errorCodes.INVALID_IDENTIFIER,
      name,
      value,
      constraint: 'http(s) URL',
    });
  }
  return urlText;
}

/** Reject repeated keys/names in a collection, reporting the first duplicate. */
export function assertUniqueKeys<T>(
  items: readonly T[],
  keyOf: (item: T) => string,
  name: string,
): void {
  requireArray(items, name);
  const seen = new Set<string>();
  for (const item of items) {
    const key = keyOf(item);
    if (seen.has(key)) {
      throw new ValidationError(`${name} contains a duplicate key: ${key}`, {
        code: errorCodes.DUPLICATE_KEY,
        name,
        value: key,
        constraint: 'unique',
      });
    }
    seen.add(key);
  }
}

/** Verify required string keys of a payload are present, non-empty and unique. */
export function requireUniqueStringMap(
  value: unknown,
  name: string,
  keys: readonly string[],
): Record<string, string> {
  const raw = requireObject(value, name);
  const result: Record<string, string> = {};
  for (const key of keys) {
    result[key] = requireNonEmptyText(raw[key], `${name}.${key}`);
  }
  return result;
}
