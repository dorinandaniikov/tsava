/** Typed, boundary-checked accessors for configuration values. */

import { TsavaError, errorCodes } from '../errors/index.ts';
import { VALID_LOG_LEVELS, type LogLevel } from './defaults.ts';

export function requireNonEmptyString(value: unknown, name: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new TsavaError(errorCodes.INVALID_OPTION, `${name} must be a non-empty string`, { name, value });
  }
  return value.trim();
}

export function optionalNonNegativeInteger(value: unknown, name: string): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new TsavaError(errorCodes.INVALID_OPTION, `${name} must be a non-negative integer`, { name, value });
  }
  return parsed;
}

export function requirePositiveInteger(value: unknown, name: string, fallback: number): number {
  if (value === undefined || value === null || value === '') return fallback;
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new TsavaError(errorCodes.INVALID_OPTION, `${name} must be a positive integer`, { name, value });
  }
  return parsed;
}

export function requireBoolean(value: unknown, name: string, fallback: boolean): boolean {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
    if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  }
  throw new TsavaError(errorCodes.INVALID_OPTION, `${name} must be a boolean`, { name, value });
}

export function requireLogLevel(value: unknown, name = 'logLevel', fallback: LogLevel = 'warn'): LogLevel {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'string' && (VALID_LOG_LEVELS as readonly string[]).includes(value)) {
    return value as LogLevel;
  }
  throw new TsavaError(errorCodes.INVALID_OPTION, `${name} must be one of ${VALID_LOG_LEVELS.join(', ')}`, {
    name,
    value,
  });
}

export function requirePattern(value: unknown, name = 'pattern', fallback: RegExp = /^[a-z]{5}-\d{5}\.md$/): RegExp {
  if (value === undefined || value === null) return fallback;
  if (value instanceof RegExp) return value;
  if (typeof value === 'string') {
    try {
      return new RegExp(value);
    } catch (cause) {
      throw new TsavaError(errorCodes.INVALID_OPTION, `${name} is not a valid regular expression`, {
        name,
        value,
        cause,
      });
    }
  }
  throw new TsavaError(errorCodes.INVALID_OPTION, `${name} must be a RegExp or pattern string`, { name, value });
}
