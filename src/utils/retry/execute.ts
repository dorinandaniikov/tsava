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
export async function withTimeout<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number,
  options: TimeoutOptions = {},
): Promise<T> {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new TypeError('timeoutMs must be a positive finite number');
  }
  if (options.signal?.aborted) throw new AbortError(options.operationName);
  const controller = new AbortController();
  let timedOut = false;
  const onExternalAbort = () => controller.abort(options.signal?.reason);
  options.signal?.addEventListener('abort', onExternalAbort, { once: true });
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort(new TimeoutError(timeoutMs, options.operationName));
    options.onTimeout?.(timeoutMs);
  }, timeoutMs);

  try {
    return await operation(controller.signal);
  } catch (error) {
    if (timedOut && !(error instanceof TimeoutError)) {
      throw new TimeoutError(timeoutMs, options.operationName);
    }
    if (controller.signal.aborted && options.signal?.aborted && !(error instanceof AbortError)) {
      throw new AbortError(options.operationName);
    }
    throw error;
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', onExternalAbort);
  }
}

/** Execute an operation with bounded attempts, exponential backoff and per-attempt timeout. */
export async function retryAsync<T>(
  operation: (signal: AbortSignal, attempt: number) => Promise<T>,
  options: RetryOptions = {},
): Promise<AttemptOutcome<T>> {
  const policy = options.policy ?? DEFAULT_RETRY_POLICY;
  const timeoutMs = clampNumber(policy.timeoutMs, 1, Number.MAX_SAFE_INTEGER);
  const shouldRetry = options.shouldRetry ?? (() => true);
  const sleep = options.delay ?? delay;
  const started = Date.now();
  let lastError: unknown = new Error('No attempts were executed');

  for (let attempt = 1; attempt <= policy.maxAttempts; attempt += 1) {
    if (options.signal?.aborted) {
      return {
        ok: false,
        error: new AbortError(options.operationName),
        attempts: attempt - 1,
        durationMs: Date.now() - started,
        timedOut: false,
        aborted: true,
      };
    }
    const attemptStart = Date.now();
    try {
      const value = await withTimeout(
        (signal) => operation(signal, attempt),
        timeoutMs,
        { operationName: options.operationName, signal: options.signal, onTimeout: options.onTimeout },
      );
      return { ok: true, value, attempts: attempt, durationMs: Date.now() - started, timedOut: false, aborted: false };
    } catch (error) {
      lastError = error;
      const timedOut = error instanceof TimeoutError;
      const aborted = error instanceof AbortError || options.signal?.aborted === true;
      const willRetry = !aborted && attempt < policy.maxAttempts && shouldRetry(error, attempt);
      const retryAfter = options.retryAfterMs?.(error);
      const backoffMs = retryAfter !== undefined
        ? clampNumber(retryAfter, 0, policy.maxDelayMs * policy.maxAttempts)
        : computeBackoffDelay(attempt - 1, policy);
      options.onAttempt?.({
        attempt,
        durationMs: Date.now() - attemptStart,
        error,
        willRetry,
        delayMs: willRetry ? backoffMs : 0,
      });
      if (!willRetry) {
        return {
          ok: false,
          error: lastError,
          attempts: attempt,
          durationMs: Date.now() - started,
          timedOut,
          aborted,
        };
      }
      try {
        await sleep(backoffMs);
      } catch (sleepError) {
        return {
          ok: false,
          error: sleepError,
          attempts: attempt,
          durationMs: Date.now() - started,
          timedOut: false,
          aborted: true,
        };
      }
    }
  }

  return {
    ok: false,
    error: lastError,
    attempts: policy.maxAttempts,
    durationMs: Date.now() - started,
    timedOut: lastError instanceof TimeoutError,
    aborted: false,
  };
}
