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

export class AbortError extends Error {
  readonly code = 'ADAPTER_ABORTED';

  constructor(operationName = 'operation') {
    super(`${operationName} was aborted`);
    this.name = 'AbortError';
  }
}

export function delay(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return signal?.aborted ? Promise.reject(new AbortError('delay')) : Promise.resolve();
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new AbortError('delay'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new AbortError('delay'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/** Race an async operation against a timeout and an optional external AbortSignal. */
