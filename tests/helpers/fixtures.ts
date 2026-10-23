/** Deterministic in-memory fixtures for unit tests. */

import type { DocumentRecord } from '../../src/core/types.ts';
import { parseDocument } from '../../src/core/parser.ts';

export function makeRawDocument(options: {
  title?: string;
  updatedAt?: string;
  topic?: string;
  summary?: string;
  body?: string;
  statements?: readonly string[];
  heading?: string;
  sourceBase?: string;
} = {}): string {
  const statements = options.statements ?? [
    'AI 算力中心建设持续推进，高性能服务器采购需求稳步增长。',
    '国产 GPU 芯片生态完善，多行业应用适配持续加快。',
  ];
  const sourceBase = options.sourceBase ?? 'https://example.org/news';
  const news = statements
    .map((text, index) => `${text}\n｜来源：${sourceBase}/${index + 1}`)
    .join('\n\n');
  return [
    options.title ?? '2026 中国国际数字贸易博览会：创新驱动数实融合',
    `更新时间：${options.updatedAt ?? '2026-09-24 11:29'}`,
    `栏目：AI Builders Digest 主题：${options.topic ?? '数字经济赋能开放合作新未来'}`,
    '',
    '摘要',
    options.summary ?? '本届展会聚焦数字孪生、跨境数据流通与人工智能商用等前沿方向。',
    '',
    '正文',
    options.body ?? '展会将于 10 月 18 日至 20 日在杭州举办，搭建政策解读与商务对接平台。',
    '',
    'AI Builders Digest 今日热点快报',
    '',
    options.heading ?? '一、国内时政',
    '',
    news,
    '',
  ].join('\n');
}

export function makeDocument(
  id = 'aczyd-24001',
  statements?: readonly string[],
  sourceBase?: string,
): DocumentRecord {
  return parseDocument(makeRawDocument({ statements, sourceBase }), `${id}.md`);
}
