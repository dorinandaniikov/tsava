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
