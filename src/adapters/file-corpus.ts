/** Filesystem adapter for loading and validating the Markdown corpus. */

import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { TsavaError, errorCodes, toTsavaError } from '../core/errors/index.ts';
import { createDocumentParser } from '../core/parser.ts';
import { resolveCorpusConfig, type ResolvedConfig } from '../core/config/index.ts';
import { createLogger, type Logger } from '../core/logging/index.ts';
import {
  tryResultAsync,
  type CorpusOptions,
  type DocumentRecord,
  type ValidationReport,
} from '../core/contracts/index.ts';
import { buildInventorySummary, detectDuplicateIds } from '../domain/corpus.ts';
import { mergeValidationReports, validateDocumentRecord, validateRawDocument } from '../validation/document.ts';
import { compareModuleIds, isSafeModuleId } from '../utils/paths.ts';

export class FileCorpusAdapter {
  readonly rootDir: string;
  readonly config: ResolvedConfig;
  private readonly pattern: RegExp;
  private readonly logger: Logger;

  constructor(options: CorpusOptions) {
    this.config = resolveCorpusConfig(options);
    this.rootDir = this.config.rootDir;
    this.pattern = this.config.pattern;
    this.limit = this.config.limit;
    this.logger = createLogger({ level: this.config.logLevel });
  }

  private readonly limit?: number;

  async listFilenames(): Promise<string[]> {
    try {
      const entries = await readdir(this.rootDir, { withFileTypes: true });
      return entries
        .filter((entry) => entry.isFile() && isSafeModuleId(entry.name) && this.pattern.test(entry.name))
        .map((entry) => entry.name)
        .sort(compareModuleIds);
    } catch (error) {
      throw toTsavaError(error, errorCodes.IO_FAILURE);
    }
  }

  async loadOne(filename: string): Promise<DocumentRecord> {
    if (!isSafeModuleId(filename)) {
      throw new TsavaError(errorCodes.INVALID_OPTION, `Invalid corpus module id: ${filename}`, {
        filename,
      });
    }
    const raw = await this.readRaw(filename);
    return createDocumentParser().parse(raw, { filename });
  }

  async loadAll(): Promise<DocumentRecord[]> {
    const filenames = await this.listFilenames();
    const selected = this.limit === undefined ? filenames : filenames.slice(0, this.limit);
    const results: DocumentRecord[] = [];
    for (const filename of selected) {
      const raw = await this.readRaw(filename);
      results.push(createDocumentParser().parse(raw, { filename }));
    }
    return results;
  }

  async validateAll(): Promise<ValidationReport> {
    const filenames = await this.listFilenames();
    const selected = this.limit === undefined ? filenames : filenames.slice(0, this.limit);
    const reports: ValidationReport[] = [];
    for (const filename of selected) {
      const raw = await this.readRaw(filename);
      const report = validateRawDocument(raw, filename);
      if (!report.passed) {
        this.logger.warn('Document validation failed', { filename }, report.issues[0]);
      }
      reports.push(report);
    }
    const merged = mergeValidationReports(reports);
    const identifiers = await this.loadAllIds(selected);
    merged.issues.push(...detectDuplicateIds(identifiers));
    merged.failed = new Set(merged.issues.map((issue) => issue.moduleId)).size;
    merged.passed = merged.failed === 0;
    this.logger.info('Validation finished', { checked: merged.checked, failed: merged.failed });
    return merged;
  }

  async writeInventoryJson(targetPath: string): Promise<string> {
    const documents = await this.loadAll();
    const summary = buildInventorySummary(documents);
    const output = resolve(targetPath);
    const written = await tryResultAsync(async () => {
      await mkdir(join(output, '..'), { recursive: true });
      await writeFile(output, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
    }, errorCodes.IO_FAILURE);
    if (!written.ok) {
      this.logger.error('Failed to write inventory', { output }, written.error);
      throw written.error;
    }
    this.logger.info('Inventory written', { output, totalModules: summary.totalModules });
    return output;
  }

  private async readRaw(filename: string): Promise<string> {
    const raw = await tryResultAsync(() => readFile(join(this.rootDir, filename), 'utf8'), errorCodes.IO_FAILURE);
    if (!raw.ok) {
      this.logger.error('Failed to read corpus module', { filename }, raw.error);
      throw raw.error;
    }
    return raw.value;
  }

  private async loadAllIds(filenames: readonly string[]): Promise<DocumentRecord[]> {
    const docs: DocumentRecord[] = [];
    for (const filename of filenames) {
      const raw = await this.readRaw(filename);
      try {
        docs.push(createDocumentParser().parse(raw, { filename }));
      } catch {
        // Already reported by validateRawDocument above.
      }
    }
    return docs;
  }
}

export function createFileCorpusAdapter(options: CorpusOptions): FileCorpusAdapter {
  return new FileCorpusAdapter(options);
}

export function validateLoadedDocuments(documents: readonly DocumentRecord[]): ValidationReport {
  const issues = documents.flatMap((doc) => validateDocumentRecord(doc));
  issues.push(...detectDuplicateIds(documents));
  const failed = new Set(issues.map((issue) => issue.moduleId)).size;
  return { checked: documents.length, passed: failed === 0, failed, issues };
}
