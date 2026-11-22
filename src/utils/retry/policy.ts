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
