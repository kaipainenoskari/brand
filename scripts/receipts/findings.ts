import { RecordFormatError, type Notice, type Parsed } from '../../src/lib/receipts/errors.ts';
import type { ReviewFinding } from '../../src/lib/receipts/schema.ts';
import { scrubText } from '../../src/lib/receipts/scrub.ts';

/**
 * The review parser (R-05 to R-11). Pure: it gets the file text and its
 * repo-relative path. Only a wrong cell count in the chosen table is fatal
 * (R-11); a file with no anchor or no matching table gives a notice.
 */

export interface ReviewRow {
  id: string;
  severity: string;
  text: string;
  /** The Status cell, or null when the table has no Status column. */
  status: string | null;
}

export interface ParsedReview {
  path: string;
  /** The review number, so review-10 wins over review-9 (R-08). */
  number: number;
  rows: ReviewRow[];
}

const HEADING = /^#{1,6}\s+(.+?)\s*#*\s*$/;
const BOLD_LEAD = /^\*\*([^*]+?)\*\*\s*:?\s*$/;
const SEPARATOR = /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;
const PLACEHOLDER = /^(|-|—|none\.?|no findings)$/i;
const SETTLED = /^\s*(resolved|fixed)\b/i;

/** Splits a table line into cells on unescaped pipes; `\|` stays in its cell as `|`. */
export function splitRow(line: string): string[] {
  const body = line
    .trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '');
  const cells: string[] = [];
  let current = '';
  for (let index = 0; index < body.length; index += 1) {
    const char = body[index];
    if (char === '\\' && body[index + 1] === '|') {
      current += '|';
      index += 1;
    } else if (char === '|') {
      cells.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

/** Plain cell text (R-10): backticks, bold and link markup reduced to their text, then scrubbed. */
export function plainCell(cell: string): string {
  const plain = cell
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .trim();
  return scrubText(plain);
}

/** The line index after the anchor (R-06), or undefined with no anchor. */
function findAnchor(lines: readonly string[]): number | undefined {
  const isNew = (text: string): boolean =>
    text.trim() === 'New Findings' || text.trim() === 'New findings';
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const heading = HEADING.exec(line)?.[1];
    const bold = BOLD_LEAD.exec(line)?.[1];
    if ((heading !== undefined && isNew(heading)) || (bold !== undefined && isNew(bold))) {
      return index + 1;
    }
  }
  for (let index = 0; index < lines.length; index += 1) {
    if (HEADING.exec(lines[index] ?? '')?.[1]?.trim() === 'Findings') {
      return index + 1;
    }
  }
  return undefined;
}

function columnOf(header: readonly string[], ...names: string[]): number {
  const lower = names.map((name) => name.toLowerCase());
  return header.findIndex((cell) => lower.includes(plainCell(cell).toLowerCase()));
}

/**
 * `parseReview(text, path)`: the rows of the first table after the anchor,
 * placeholders skipped. That table must have a `Finding` column. Without a `#`
 * or `ID` column, a row is named after its review file and its place in it.
 */
export function parseReview(text: string, path: string): Parsed<ReviewRow[]> {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const notices: Notice[] = [];
  const start = findAnchor(lines);
  if (start === undefined) {
    notices.push({ path, reason: 'no New Findings or Findings heading; 0 findings read' });
    return { result: [], notices };
  }
  let headerIndex = -1;
  for (let index = start; index < lines.length - 1; index += 1) {
    if (
      (lines[index] ?? '').trim().startsWith('|') &&
      SEPARATOR.test((lines[index + 1] ?? '').trim())
    ) {
      headerIndex = index;
      break;
    }
  }
  if (headerIndex === -1) {
    notices.push({ path, reason: 'no findings table after the findings heading; 0 findings read' });
    return { result: [], notices };
  }
  const header = splitRow(lines[headerIndex] ?? '');
  const idColumn = columnOf(header, '#', 'ID');
  const findingColumn = columnOf(header, 'Finding');
  if (findingColumn === -1) {
    notices.push({
      path,
      reason: 'the findings table has no Finding column; 0 findings read',
    });
    return { result: [], notices };
  }
  const severityColumn = columnOf(header, 'Severity');
  const statusColumn = columnOf(header, 'Status');
  const file = /review-(\d+)\.md$/.exec(path)?.[1] ?? '0';

  const result: ReviewRow[] = [];
  for (let index = headerIndex + 2; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    if (!line.trim().startsWith('|')) {
      break;
    }
    const cells = splitRow(line);
    if (cells.length !== header.length) {
      throw new RecordFormatError(
        path,
        index + 1,
        `findings row has ${cells.length} cells but the header has ${header.length}`,
      );
    }
    const id =
      idColumn === -1 ? `N-${file}-${result.length + 1}` : plainCell(cells[idColumn] ?? '');
    const finding = plainCell(cells[findingColumn] ?? '');
    if (PLACEHOLDER.test(finding) || id === '-' || id === '—') {
      continue;
    }
    result.push({
      id,
      severity: severityColumn === -1 ? '' : plainCell(cells[severityColumn] ?? ''),
      text: finding,
      status: statusColumn === -1 ? null : plainCell(cells[statusColumn] ?? ''),
    });
  }
  return { result, notices };
}

/** A row is settled only when its Status cell starts with resolved or fixed (R-09). */
export function isSettled(row: Pick<ReviewRow, 'status'>): boolean {
  return row.status !== null && SETTLED.test(row.status);
}

export interface MergedFindings {
  findings: ReviewFinding[];
  /** Whether any winning row came from a table with a Status column (R-19). */
  anyStatus: boolean;
}

/**
 * `mergeFindings(stepKey, perFile)` (R-08): rows with the same ID (case
 * ignored) across a step's review files are one finding. The row from the
 * highest-numbered file wins; findings keep their first-seen order.
 */
export function mergeFindings(stepKey: string, perFile: readonly ParsedReview[]): MergedFindings {
  const ordered = [...perFile].sort((a, b) => a.number - b.number);
  const winners = new Map<string, { row: ReviewRow; path: string }>();
  for (const file of ordered) {
    for (const row of file.rows) {
      winners.set(row.id.toLowerCase(), { row, path: file.path });
    }
  }
  const findings: ReviewFinding[] = [];
  let anyStatus = false;
  for (const [key, { row, path }] of winners) {
    anyStatus ||= row.status !== null;
    findings.push({
      findingRef: `${stepKey}/${key}`,
      stepKey,
      findingId: row.id,
      severity: row.severity,
      text: row.text,
      outcome: isSettled(row) ? 'settled' : 'raised',
      reviewPath: path,
    });
  }
  return { findings, anyStatus };
}
