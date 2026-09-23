/** Deterministic content digests. Only depends on Node standard library. */

import { createHash } from 'node:crypto';

export function sha256Hex(input: string | Uint8Array): string {
  return createHash('sha256').update(input).digest('hex');
}

export function shortDigest(input: string | Uint8Array, length = 12): string {
  return sha256Hex(input).slice(0, Math.max(1, Math.min(64, length)));
}
