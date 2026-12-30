import { createHash } from 'node:crypto';
import { selectFixLine } from '../loop.ts';

/**
 * The diary reader (R-32a; NFR6.5): finds the diary line that records the
 * fix of a failed lap and returns a link to it, never its text. The line's
 * text is hashed (`lineDigest`) only so that the digest changes when it does
 * (R-38a); the export never gets it.
 */

export interface DiaryFix {
  at: string;
  /** The diary file, repo-relative. */
  href: string;
  /** SHA-256 of the line, for the digest only. */
  lineDigest: string;
}

const DIARY_LINE = /^(?:[-*]\s+)?(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z)\b/;

/**
 * Every line under `## Deviations` that starts with an ISO time and contains
 * "review" and "fix" (case ignored) and the verdict `NOT-READY`.
 */
export function readFixLines(text: string, href: string): DiaryFix[] {
  const found: DiaryFix[] = [];
  let inDeviations = false;
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    if (line.startsWith('## ')) {
      inDeviations = line.trim() === '## Deviations';
      continue;
    }
    if (!inDeviations) {
      continue;
    }
    const match = DIARY_LINE.exec(line.trim());
    const lower = line.toLowerCase();
    if (
      match === null ||
      !lower.includes('review') ||
      !lower.includes('fix') ||
      !line.includes('NOT-READY')
    ) {
      continue;
    }
    found.push({
      at: match[1] ?? '',
      href,
      lineDigest: createHash('sha256').update(line.trim(), 'utf8').digest('hex'),
    });
  }
  return found;
}

/**
 * `findFixLine(diaryText, lapAt, href)`: the matching line with the earliest
 * time at or after the lap's time (diaries are written newest first, so file
 * order is not used). Null with a null lap time or no matching line.
 */
export function findFixLine(text: string, lapAt: string | null, href: string): DiaryFix | null {
  return selectFixLine(readFixLines(text, href), lapAt);
}
