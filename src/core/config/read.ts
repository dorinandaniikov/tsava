/** Resolved runtime configuration and environment variable accessors. */

import { resolve } from 'node:path';
import { TsavaError, errorCodes } from '../errors/index.ts';
import type { CorpusOptions } from '../contracts/index.ts';
import { resolveRetryPolicy, type RetryPolicy } from '../../utils/retry/index.ts';
import { DEFAULT_CONFIG, CONFIG_KEYS, type LogLevel } from './defaults.ts';
import {
  optionalNonNegativeInteger,
  requireBoolean,
  requireLogLevel,
  requireNonEmptyString,
  requirePattern,
  requirePositiveInteger,
} from './accessors.ts';

export interface ResolvedConfig {
  readonly rootDir: string;
  readonly pattern: RegExp;
  readonly limit?: number;
  readonly maxSources: number;
  readonly strict: boolean;
  readonly logLevel: LogLevel;
}

export function resolveCorpusConfig(options: Partial<CorpusOptions> = {}, env: NodeJS.ProcessEnv = process.env): ResolvedConfig {
  if (!options || typeof options !== 'object') {
    throw new TsavaError(errorCodes.INVALID_OPTION, 'options must be an object');
  }
  const rawRoot = options.rootDir ?? env[CONFIG_KEYS.rootDir] ?? DEFAULT_CONFIG.rootDir;
  return {
    rootDir: resolve(requireNonEmptyString(rawRoot, 'rootDir')),
    pattern: requirePattern(options.pattern, 'pattern', DEFAULT_CONFIG.pattern),
    limit: optionalNonNegativeInteger(options.limit ?? env[CONFIG_KEYS.limit], 'limit'),
    maxSources: requirePositiveInteger(env[CONFIG_KEYS.maxSources], 'maxSources', DEFAULT_CONFIG.maxSources),
    strict: requireBoolean(options.strict ?? env[CONFIG_KEYS.strict], 'strict', DEFAULT_CONFIG.strict),
    logLevel: requireLogLevel(options.logLevel ?? env[CONFIG_KEYS.logLevel], 'logLevel', DEFAULT_CONFIG.logLevel),
  };
}

export function getEnvString(env: NodeJS.ProcessEnv, key: string): string | undefined {
  const value = env[key];
  return value === undefined || !value.trim() ? undefined : value.trim();
}

export function getEnvInteger(env: NodeJS.ProcessEnv, key: string, name = key): number | undefined {
  return optionalNonNegativeInteger(getEnvString(env, key), name);
}

export function getEnvBoolean(env: NodeJS.ProcessEnv, key: string, name = key): boolean | undefined {
  const value = getEnvString(env, key);
  return value === undefined ? undefined : requireBoolean(value, name, false);
}

export function getEnvLogLevel(env: NodeJS.ProcessEnv, key: string, fallback: LogLevel = DEFAULT_CONFIG.logLevel): LogLevel {
  return requireLogLevel(getEnvString(env, key), key, fallback);
}
