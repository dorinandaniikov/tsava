/** Pure retry/backoff policy calculations (no internal layer dependencies). */

export interface RetryPolicy {
  readonly maxAttempts: number;
  readonly initialDelayMs: number;
  readonly maxDelayMs: number;
  readonly backoffFactor: number;
  readonly jitterRatio: number;
  readonly timeoutMs: number;
}

export const DEFAULT_RETRY_POLICY: Readonly<RetryPolicy> = Object.freeze({
  maxAttempts: 3,
  initialDelayMs: 25,
  maxDelayMs: 1000,
  backoffFactor: 2,
  jitterRatio: 0.2,
  timeoutMs: 5000,
});

export interface RetryPolicyInput extends Partial<RetryPolicy> {}

export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Validate and normalize a user-supplied retry policy; throws TypeError on invalid values. */
export function resolveRetryPolicy(input: RetryPolicyInput = {}, fallback: RetryPolicy = DEFAULT_RETRY_POLICY): RetryPolicy {
  if (input === null || typeof input !== 'object') {
    throw new TypeError('retry policy must be an object');
  }
  const numeric = (name: keyof RetryPolicy, min: number): number => {
    const value = input[name] ?? fallback[name];
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min) {
      throw new TypeError(`retry.${name} must be a finite number >= ${min}`);
    }
    return value;
  };
  const maxAttempts = Math.floor(numeric('maxAttempts', 1));
  const initialDelayMs = Math.floor(numeric('initialDelayMs', 0));
  const maxDelayMs = Math.floor(numeric('maxDelayMs', 0));
  if (maxDelayMs < initialDelayMs) {
    throw new TypeError('retry.maxDelayMs must be >= retry.initialDelayMs');
  }
  const backoffFactor = numeric('backoffFactor', 1);
  const jitterRatio = numeric('jitterRatio', 0);
  if (jitterRatio > 1) {
    throw new TypeError('retry.jitterRatio must be <= 1');
  }
  const timeoutMs = Math.floor(numeric('timeoutMs', 1));
  return { maxAttempts, initialDelayMs, maxDelayMs, backoffFactor, jitterRatio, timeoutMs };
}

/** Exponential delay for a zero-based retry index with bounded deterministic jitter. */
export function computeBackoffDelay(
  retryIndex: number,
  policy: RetryPolicy = DEFAULT_RETRY_POLICY,
  random: () => number = Math.random,
): number {
  if (!Number.isInteger(retryIndex) || retryIndex < 0) {
    throw new TypeError('retryIndex must be a non-negative integer');
  }
  const base = policy.initialDelayMs * Math.pow(policy.backoffFactor, retryIndex);
  const capped = clampNumber(base, policy.initialDelayMs, policy.maxDelayMs);
  if (policy.jitterRatio <= 0 || capped <= 0) return Math.floor(capped);
  const unit = random();
  const factor = 1 - policy.jitterRatio / 2 + policy.jitterRatio * (Number.isFinite(unit) ? clampNumber(unit, 0, 1) : 0.5);
  return Math.floor(clampNumber(capped * factor, 0, policy.maxDelayMs));
}

/** Delay advertised by a remote peer in milliseconds, or undefined when absent/invalid. */
export function parseRetryAfterMs(value: string | number | null | undefined, now: () => number = Date.now): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? Math.floor(value) : undefined;
  }
  const trimmed = value.trim();
  const seconds = Number(trimmed);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.floor(seconds * 1000);
  const dateMs = Date.parse(trimmed);
  if (!Number.isFinite(dateMs)) return undefined;
  return Math.max(0, Math.floor(dateMs - now()));
}
