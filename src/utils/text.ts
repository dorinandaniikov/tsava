/** Pure text helpers for parsing the Markdown corpus. No internal layer imports. */

export function normalizeLineEndings(input: string): string {
  return input.replace(/\r\n?/g, '\n');
}

export function stripBom(input: string): string {
  return input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
}

export function splitLines(input: string): string[] {
  return normalizeLineEndings(stripBom(input)).split('\n');
}

export function compactWhitespace(input: string): string {
  return input.replace(/\s+/g, ' ').trim();
}

export function countOccurrences(input: string, needle: string): number {
  if (needle.length === 0) return 0;
  let count = 0;
  let from = 0;
  for (;;) {
    const index = input.indexOf(needle, from);
    if (index === -1) return count;
    count += 1;
    from = index + needle.length;
  }
}

/**
 * Extracts the value of a `标签：值` metadata line.
 * Returns null when the line does not start with the given label.
 */
export function extractField(line: string, label: string): string | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith(label)) return null;
  const rest = trimmed.slice(label.length);
  if (rest.length > 0 && !/^[：:\s]/.test(rest)) return null;
  return compactWhitespace(rest.replace(/^[：:\s]+/, ''));
}

export function truncate(input: string, maxLength: number): string {
  if (maxLength < 0) return '';
  return input.length <= maxLength ? input : input.slice(0, maxLength);
}
