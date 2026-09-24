/** Pure parser for the AI Builders Digest Markdown corpus. */

import { TsavaError, errorCodes } from './errors.ts';
import type { DocumentRecord, DocumentSection, NewsItem, SourceRef } from './types.ts';
import { extractField, splitLines, truncate } from '../utils/text.ts';
import { parseModuleId } from '../utils/paths.ts';
import { shortDigest } from '../utils/digest.ts';

export const SOURCE_PREFIX = '｜来源：';
export const NEWS_DIGEST_HEADING = 'AI Builders Digest 今日热点快报';
export const SECTION_HEADING_PATTERN = /^[一二三四五六七八九十]+、/;
export const TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;

export interface ParseOptions {
  filename: string;
  maxSources?: number;
  strict?: boolean;
}

