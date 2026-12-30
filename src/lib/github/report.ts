import type { FieldName, GitHubError } from './client.ts';
import { SUMMARY_HEADING, errorLine } from './copy.ts';
import { escapeLineStart, escapeText } from './markdown.ts';

/**
 * What a publish run says at the end (u7 BR6.4 to BR6.6; entities
 * PublishReport). The entry script prints `lines` and appends
 * `summaryMarkdown` to the run's summary page.
 */

export type PublishOutcome =
  | 'nothing-changed'
  | 'updated'
  | 'refused'
  | 'stopped'
  | 'readme-failed'
  | 'outcome-unknown'
  | 'fields-failed';

export type ReadmeState = 'changed' | 'unchanged' | 'failed' | 'unknown' | 'not-tried';
export type FieldState = 'changed' | 'unchanged' | 'failed' | 'unknown' | 'not-tried';

export interface PublishReport {
  outcome: PublishOutcome;
  readme: ReadmeState;
  fields: Record<FieldName, FieldState>;
  lines: string[];
  error?: string;
  exitCode: 0 | 1;
}

/** 0 only for the two outcomes where nothing went wrong. */
export function exitCodeFor(outcome: PublishOutcome): 0 | 1 {
  return outcome === 'nothing-changed' || outcome === 'updated' ? 0 : 1;
}

/** BR6.6: the operation, GitHub's status and its message; nothing else from the error. */
export function formatError(error: GitHubError): string {
  return errorLine(error.operation, error.status, error.message);
}

/** The run's summary page section for any lines: the heading, then each line as literal text. */
export function summaryLines(lines: readonly string[]): string {
  const body = lines.map((line) => escapeLineStart(escapeText(line)));
  return `## ${SUMMARY_HEADING}\n\n${body.join('\n\n')}\n`;
}

/** The run's summary page section for a report (BR6.5). */
export function summaryMarkdown(report: PublishReport): string {
  return summaryLines(report.lines);
}
