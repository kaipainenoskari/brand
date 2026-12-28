import type { ScannedLine } from './scan.ts';
import type { WritingIssue } from './types.ts';

/**
 * The guide splitter (u4 BR2.1, BR2.7). A guide body has exactly one
 * `## In this build` heading outside fenced code: the lines before it are the
 * general part and the lines after it are the "In this build" part. Problems
 * come back as issues; nothing throws (security-design review fix, minor 2).
 */

export const IN_THIS_BUILD = 'In this build';
export const USE_HEADING = "use '## In this build'";

export interface GuideSplit {
  /** The lines before the heading; every line when the heading count is not one. */
  general: ScannedLine[];
  /** The lines after the heading; empty when the heading count is not one. */
  inThisBuild: ScannedLine[];
  issues: WritingIssue[];
}

/** The lines' text, joined with LF. */
export function linesText(lines: readonly ScannedLine[]): string {
  return lines.map((line) => line.raw).join('\n');
}

export function splitGuide(file: string, lines: readonly ScannedLine[]): GuideSplit {
  const issues: WritingIssue[] = [];
  const found: number[] = [];

  lines.forEach((line, index) => {
    if (line.heading !== IN_THIS_BUILD) {
      return;
    }
    if (line.kind === 'heading' && line.level === 2) {
      found.push(index);
    } else if (line.kind === 'heading') {
      issues.push({
        severity: 'fatal',
        file,
        line: line.number,
        message: `a level-${line.level ?? 0} '${IN_THIS_BUILD}' heading: ${USE_HEADING}`,
      });
    } else if (line.kind === 'setext-underline') {
      issues.push({
        severity: 'fatal',
        file,
        line: line.number - 1,
        message: `an underlined '${IN_THIS_BUILD}' heading: ${USE_HEADING}`,
      });
    }
  });

  const [first, second] = found;
  if (first !== undefined && second === undefined) {
    return { general: lines.slice(0, first), inThisBuild: lines.slice(first + 1), issues };
  }
  if (second !== undefined) {
    issues.push({
      severity: 'fatal',
      file,
      line: lines[second]?.number ?? 0,
      message: `found ${found.length} '## ${IN_THIS_BUILD}' headings; a guide has exactly one`,
    });
  } else if (issues.length === 0) {
    issues.push({
      severity: 'fatal',
      file,
      message: `found no '## ${IN_THIS_BUILD}' heading; a guide has exactly one`,
    });
  }
  return { general: [...lines], inThisBuild: [], issues };
}
