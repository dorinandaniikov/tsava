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

