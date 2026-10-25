/** Discriminated result envelope and combinators. */

import { toTsavaError, type ErrorCode } from '../errors/index.ts';

export type Result<T, E = ReturnType<typeof toTsavaError>> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

export function err<E>(error: E): Result<never, E> {
  return { ok: false, error };
}

export function isOk<T, E>(result: Result<T, E>): result is { ok: true; value: T } {
  return result.ok;
}

export function isErr<T, E>(result: Result<T, E>): result is { ok: false; error: E } {
  return !result.ok;
}

/** Execute a throwing operation and capture any failure as a typed result. */
export function tryResult<T>(operation: () => T, fallbackCode?: ErrorCode): Result<T, ReturnType<typeof toTsavaError>> {
  try {
    return ok(operation());
  } catch (error) {
    return err(toTsavaError(error, fallbackCode));
  }
}

/** Execute an async operation and capture any failure as a typed result. */
export async function tryResultAsync<T>(
  operation: () => Promise<T>,
  fallbackCode?: ErrorCode,
): Promise<Result<T, ReturnType<typeof toTsavaError>>> {
  try {
    return ok(await operation());
  } catch (error) {
    return err(toTsavaError(error, fallbackCode));
  }
}

export function unwrapResult<T, E>(result: Result<T, E>): T {
  if (result.ok) return result.value;
  throw result.error;
}

export function unwrapResultOr<T, E>(result: Result<T, E>, fallback: T): T {
  return result.ok ? result.value : fallback;
}

export function mapResult<T, U, E>(result: Result<T, E>, mapper: (value: T) => U): Result<U, E> {
  return result.ok ? ok(mapper(result.value)) : result;
}
