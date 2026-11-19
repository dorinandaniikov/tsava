/** Timeout and retry execution primitives with abort support (no internal layer deps). */

import { clampNumber, DEFAULT_RETRY_POLICY, type RetryPolicy } from './policy.ts';

export interface TimeoutOptions {
  readonly operationName?: string;
  readonly signal?: AbortSignal;
  readonly onTimeout?: (durationMs: number) => void;
}

export interface RetryOptions extends TimeoutOptions {
  readonly policy?: RetryPolicy;
  readonly shouldRetry?: (error: unknown, attempt: number) => boolean;
  readonly delay?: (ms: number) => Promise<void>;
  readonly onAttempt?: (event: RetryAttemptEvent) => void;
  readonly retryAfterMs?: (error: unknown) => number | undefined;
}

export interface RetryAttemptEvent {
  readonly attempt: number;
  readonly durationMs: number;
  readonly error: unknown;
  readonly willRetry: boolean;
  readonly delayMs: number;
}

export type AttemptOutcome<T> =
  | { ok: true; value: T; attempts: number; durationMs: number; timedOut: false; aborted: false }
  | { ok: false; error: unknown; attempts: number; durationMs: number; timedOut: boolean; aborted: boolean };

export class TimeoutError extends Error {
  readonly code = 'ADAPTER_TIMEOUT';
  readonly timeoutMs: number;
  readonly operationName: string;

  constructor(timeoutMs: number, operationName = 'operation') {
    super(`${operationName} timed out after ${timeoutMs}ms`);
    this.name = 'TimeoutError';
    this.timeoutMs = timeoutMs;
    this.operationName = operationName;
  }
}
