/** Sanitization of diagnostics crossing adapter boundaries (pure utils layer). */

const SENSITIVE_KEY = /(?:pass(?:word|wd)?|secret|token|api[-_]?key|authorization|cookie|credential|session|private[-_]?key|access[-_]?key)/i;
const SENSITIVE_VALUE = /(?:Bearer\s+\S+|Basic\s+[A-Za-z0-9+/=]+|(?:token|key|secret|password|pwd|sig|signature)=[^\s&]+)/gi;
const ANSI_PATTERN = /\u001b\[[0-9;]*[A-Za-z]/g;
const CONTROL_PATTERN = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
const URL_CREDENTIALS = /([a-z][a-z0-9+.-]*:\/\/)[^/\s@]+@/gi;
const MAX_MESSAGE_LENGTH = 512;
const MAX_CONTEXT_KEYS = 16;
const MAX_CONTEXT_DEPTH = 3;
const MAX_STRING_LENGTH = 240;

export interface SanitizedDiagnostic {
  readonly code: string;
  readonly message: string;
  readonly retryable: boolean;
  readonly context?: Readonly<Record<string, unknown>>;
  readonly attempts?: number;
  readonly durationMs?: number;
}

export interface DiagnosticInput {
  readonly code?: string;
  readonly message: string;
  readonly retryable?: boolean;
  readonly context?: Record<string, unknown>;
  readonly attempts?: number;
  readonly durationMs?: number;
}

export function sanitizeText(raw: unknown, maxLength: number = MAX_MESSAGE_LENGTH): string {
  let text = typeof raw === 'string' ? raw : String(raw ?? '');
  text = text.replace(ANSI_PATTERN, '').replace(CONTROL_PATTERN, ' ');
  text = text.replace(URL_CREDENTIALS, '$1[redacted]@');
  text = text.replace(SENSITIVE_VALUE, '[redacted]');
  text = text.replace(/\s+/g, ' ').trim();
  if (text.length > maxLength) text = `${text.slice(0, maxLength - 3)}...`;
  return text || 'unknown error';
}

/** Portable path rendering that strips traversal prefixes and normalizes separators. */
export function sanitizeLocation(location: unknown): string {
  if (typeof location !== 'string') return sanitizeText(location, MAX_STRING_LENGTH);
  const normalized = location.replace(/\\/g, '/');
  return sanitizeText(normalized.replace(/^[A-Za-z]:\//, ''), MAX_STRING_LENGTH);
}

/** Produce a JSON-safe context object with redacted keys and bounded size/depth. */
export function sanitizeContext(
  context?: Record<string, unknown>,
  depth: number = 0,
): Record<string, unknown> | undefined {
  if (!context || depth > MAX_CONTEXT_DEPTH) return undefined;
  const out: Record<string, unknown> = {};
  for (const [key, rawValue] of Object.entries(context).slice(0, MAX_CONTEXT_KEYS)) {
    if (SENSITIVE_KEY.test(key)) {
      out[key] = '[redacted]';
      continue;
    }
    out[key] = sanitizeValue(rawValue, depth + 1);
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeValue(value: unknown, depth: number): unknown {
  if (value === null || value === undefined) return undefined;
  if (typeof value === 'string') return sanitizeText(value, MAX_STRING_LENGTH);
  if (typeof value === 'number') return Number.isFinite(value) ? value : String(value);
  if (typeof value === 'boolean') return value;
  if (typeof value === 'bigint') return value.toString();
  if (value instanceof Error) return sanitizeText(value.message, MAX_STRING_LENGTH);
  if (value instanceof RegExp) return value.source;
  if (Array.isArray(value)) {
    return value.slice(0, MAX_CONTEXT_KEYS).map((item) => sanitizeValue(item, depth + 1)).filter((item) => item !== undefined);
  }
  if (typeof value === 'object') {
    return sanitizeContext(value as Record<string, unknown>, depth) ?? {};
  }
  return sanitizeText(value, MAX_STRING_LENGTH);
}

export function sanitizeDiagnostic(input: DiagnosticInput): SanitizedDiagnostic {
  const diagnostic: SanitizedDiagnostic = {
    code: sanitizeText(input.code ?? 'ADAPTER_ERROR', 64),
    message: sanitizeText(input.message),
    retryable: input.retryable === true,
  };
  const context = sanitizeContext(input.context);
  if (context) diagnostic.context = context;
  if (input.attempts !== undefined && Number.isInteger(input.attempts) && input.attempts >= 0) {
    diagnostic.attempts = input.attempts;
  }
  if (input.durationMs !== undefined && Number.isFinite(input.durationMs) && input.durationMs >= 0) {
    diagnostic.durationMs = Math.floor(input.durationMs);
  }
  return diagnostic;
}
