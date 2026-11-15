/** Validated default values for corpus configuration. */

export const DEFAULT_CONFIG = {
  rootDir: '.',
  pattern: /^[a-z]{5}-\d{5}\.md$/,
  maxSources: 10000,
  limit: undefined as number | undefined,
  logLevel: 'warn' as const,
  strict: true,
} as const;

export const VALID_LOG_LEVELS = ['silent', 'error', 'warn', 'info', 'debug'] as const;

export type LogLevel = (typeof VALID_LOG_LEVELS)[number];

export const CONFIG_ENV_PREFIX = 'TSAVA_';

export const CONFIG_KEYS = {
  rootDir: `${CONFIG_ENV_PREFIX}ROOT_DIR`,
  limit: `${CONFIG_ENV_PREFIX}LIMIT`,
  maxSources: `${CONFIG_ENV_PREFIX}MAX_SOURCES`,
  logLevel: `${CONFIG_ENV_PREFIX}LOG_LEVEL`,
  strict: `${CONFIG_ENV_PREFIX}STRICT`,
  timeoutMs: `${CONFIG_ENV_PREFIX}TIMEOUT_MS`,
  maxAttempts: `${CONFIG_ENV_PREFIX}MAX_ATTEMPTS`,
  retryDelayMs: `${CONFIG_ENV_PREFIX}RETRY_DELAY_MS`,
  maxRemoteBytes: `${CONFIG_ENV_PREFIX}MAX_REMOTE_BYTES`,
} as const;
