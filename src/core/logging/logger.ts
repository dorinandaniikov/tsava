/** Structured logging primitives shared by all layers. */

import { toTsavaError, type ErrorCode } from '../errors/index.ts';
import { VALID_LOG_LEVELS, type LogLevel } from '../config/defaults.ts';

export interface LogRecord {
  level: Exclude<LogLevel, 'silent'>;
  message: string;
  timestamp: string;
  context?: Record<string, unknown>;
  error?: {
    code: ErrorCode;
    message: string;
    retryable: boolean;
  };
}

export interface LogSink {
  write(record: LogRecord): void;
}

const LEVEL_SEVERITY: Readonly<Record<LogLevel, number>> = {
  silent: 100,
  error: 40,
  warn: 30,
  info: 20,
  debug: 10,
};

export function isLevelEnabled(configured: LogLevel, candidate: Exclude<LogLevel, 'silent'>): boolean {
  return LEVEL_SEVERITY[candidate] >= LEVEL_SEVERITY[configured];
}

export function isValidLogLevel(value: unknown): value is LogLevel {
  return typeof value === 'string' && (VALID_LOG_LEVELS as readonly string[]).includes(value);
}

/** Sanitize context values so records remain JSON-serializable. */
export function normalizeContext(context?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!context) return undefined;
  const normalized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(context)) {
    if (value instanceof Error) {
      normalized[key] = toTsavaError(value).message;
    } else if (value instanceof RegExp) {
      normalized[key] = value.source;
    } else if (typeof value === 'bigint') {
      normalized[key] = value.toString();
    } else if (value === undefined) {
      continue;
    } else {
      normalized[key] = value;
    }
  }
  return Object.keys(normalized).length > 0 ? normalized : undefined;
}

export function createLogRecord(
  level: Exclude<LogLevel, 'silent'>,
  message: string,
  context?: Record<string, unknown>,
  error?: unknown,
  now: () => Date = () => new Date(),
): LogRecord {
  const record: LogRecord = {
    level,
    message,
    timestamp: now().toISOString(),
  };
  const safeContext = normalizeContext(context);
  if (safeContext) record.context = safeContext;
  if (error !== undefined) {
    const normalized = toTsavaError(error);
    record.error = {
      code: normalized.code,
      message: normalized.message,
      retryable: normalized.retryable,
    };
  }
  return record;
}

export function formatLogRecord(record: LogRecord): string {
  const parts = [`[${record.timestamp}] [${record.level.toUpperCase()}] ${record.message}`];
  if (record.context) parts.push(`context=${JSON.stringify(record.context)}`);
  if (record.error) parts.push(`error=[${record.error.code}] ${record.error.message}`);
  return parts.join(' ');
}

/** Buffered sink used by tests and CLI output adapters. */
export class MemoryLogSink implements LogSink {
  readonly records: LogRecord[] = [];

  write(record: LogRecord): void {
    this.records.push(record);
  }
}

