/** Filename and corpus path utilities. Pure JS (no internal layer imports). */

export const MODULE_ID_PATTERN = /^[a-z]{5}-\d{5}\.md$/;

export interface ModuleIdParts {
  id: string;
  prefix: string;
  serial: string;
  filename: string;
}

export function parseModuleId(filename: string): ModuleIdParts | null {
  const base = filename.replace(/\\/g, '/').split('/').pop() ?? '';
  if (!MODULE_ID_PATTERN.test(base)) return null;
  const [prefix, serialWithExt] = base.split('-');
  return {
    id: base.slice(0, -3),
    prefix,
    serial: serialWithExt.slice(0, 5),
    filename: base,
  };
}

export function compareModuleIds(a: string, b: string): number {
  const left = parseModuleId(a);
  const right = parseModuleId(b);
  if (!left || !right) return a.localeCompare(b);
  const prefixCmp = left.prefix.localeCompare(right.prefix);
  return prefixCmp !== 0 ? prefixCmp : left.serial.localeCompare(right.serial);
}

/** Returns true when filename is a bare, safe corpus module id. */
export function isSafeModuleId(filename: string): boolean {
  const parts = parseModuleId(filename);
  return parts !== null && parts.filename === filename;
}
