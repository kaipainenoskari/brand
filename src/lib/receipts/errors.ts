/**
 * Errors and notices of the receipts rule (security-design "Precise
 * contracts"). A `RecordFormatError` stops the receipts command and names the
 * record file and line; a notice is printed and never fails anything.
 */

export class RecordFormatError extends Error {
  readonly path: string;
  readonly line: number;
  readonly reason: string;

  constructor(path: string, line: number, reason: string) {
    super(`${path}:${line}: ${reason}`);
    this.name = 'RecordFormatError';
    this.path = path;
    this.line = line;
    this.reason = reason;
  }
}

export interface Notice {
  path: string;
  reason: string;
}

/** What every record parser returns: its result plus the notices it raised. */
export interface Parsed<T> {
  result: T;
  notices: Notice[];
}

/** The command's printed form of a notice. */
export function formatNotice(notice: Notice): string {
  return `receipts: notice: ${notice.path}: ${notice.reason}`;
}
