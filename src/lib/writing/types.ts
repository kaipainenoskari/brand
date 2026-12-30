import type { GuideFrontMatter, NoteFrontMatter, Source } from './schema.ts';

/**
 * The shapes the writing loader returns (u4 `entities.md`; security-design
 * "Precise contracts").
 */

export type { Source };

export type Kind = 'guide' | 'note';

interface PieceBase {
  /** The file name without `.md` (BR1.3). */
  slug: string;
  /** The repo-relative path of the file, with forward slashes. */
  file: string;
  /** The raw Markdown body after the front matter, BOM dropped and line ends as LF. */
  body: string;
}

export interface Note extends PieceBase, NoteFrontMatter {
  kind: 'note';
}

export interface Guide extends PieceBase, GuideFrontMatter {
  kind: 'guide';
  /**
   * The body before the one `## In this build` heading. A check input only
   * (BR2.1, BR2.3): nothing renders it; U5 renders the whole body.
   */
  general: string;
  /** The body after that heading; a check input only. */
  inThisBuild: string;
}

export type Piece = Guide | Note;

export type Severity = 'fatal' | 'warning';

/** One problem found while loading writing (`entities.md` WritingIssue). */
export interface WritingIssue {
  severity: Severity;
  /** The repo-relative path of the file the issue is about. */
  file: string;
  /** The 1-based line in that file, when the issue has one. */
  line?: number;
  /** The front-matter field path, when the issue has one (such as `sources.0.href`). */
  field?: string;
  message: string;
}

/**
 * The one error the loader throws: every fatal issue, all at once
 * (NFR10.12; W1 step 5). Warnings are never in it.
 */
export class WritingError extends Error {
  readonly issues: readonly WritingIssue[];

  constructor(issues: readonly WritingIssue[]) {
    const lines = issues.map((issue) => `  ${formatPlace(issue)}: ${issue.message}`);
    super(`writing: ${issues.length} fatal issue(s):\n${lines.join('\n')}`);
    this.name = 'WritingError';
    this.issues = issues;
  }
}

/** `<file>:<line> <field>`, leaving out what the issue does not have. */
export function formatPlace(issue: WritingIssue): string {
  const line = issue.line === undefined ? '' : `:${issue.line}`;
  const field = issue.field === undefined ? '' : ` ${issue.field}`;
  return `${issue.file}${line}${field}`;
}
