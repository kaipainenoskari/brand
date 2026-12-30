/**
 * The one line scanner every body rule reads (u4 BR2.7; security-design
 * "One scanner, pure checks"), so "outside code" means the same thing in the
 * heading split (BR2.1), the term check (BR2.3) and the body checks (BR1.6,
 * BR1.8, BR1.10 to BR1.12).
 *
 * Kept deliberately small: fenced code (``` and ~~~), ATX and setext headings,
 * inline code spans on one line, and HTML comments (which may span lines).
 * Indented code blocks are read as prose, so a rule never misses text in them.
 */

export type LineKind = 'code' | 'heading' | 'setext-underline' | 'prose';

export interface ScannedLine {
  /** The 1-based line number (counted from `firstLine`). */
  number: number;
  /** The line as read, without its line end. */
  raw: string;
  /** `code` is a fence line or a line inside a fence. */
  kind: LineKind;
  /** For a heading, 1 to 6; for a setext underline, 1 (`=`) or 2 (`-`). */
  level?: number;
  /** For a heading, its text without the `#` marks; for a setext underline, the text above it. */
  heading?: string;
  /** `raw` with inline code spans blanked out; empty for code lines. */
  noCode: string;
  /** `noCode` with HTML comments blanked out too; empty for code lines. */
  visible: string;
}

const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const FENCE_CLOSE = /^ {0,3}(`{3,}|~{3,})[ \t]*$/;
const ATX = /^ {0,3}(#{1,6})([ \t].*)?$/;
const SETEXT = /^ {0,3}(=+|-+)[ \t]*$/;

/** The byte-order mark some editors put at the start of a UTF-8 file. */
export const BOM = String.fromCharCode(0xfeff);

/** Drops a leading BOM and reads CRLF (and a lone CR) as LF (BR2.7). */
export function normaliseText(text: string): string {
  const withoutBom = text.startsWith(BOM) ? text.slice(BOM.length) : text;
  return withoutBom.replace(/\r\n?/g, '\n');
}

function blank(text: string, start: number, end: number): string {
  return text.slice(0, start) + ' '.repeat(end - start) + text.slice(end);
}

/** Blanks out inline code spans: a run of N backticks up to the next run of exactly N. */
export function maskInlineCode(line: string): string {
  const runs = [...line.matchAll(/`+/g)].map((match) => ({
    start: match.index,
    length: match[0].length,
  }));
  let masked = line;
  let index = 0;
  while (index < runs.length) {
    const open = runs[index];
    if (open === undefined) {
      break;
    }
    const closeIndex = runs.findIndex(
      (run, position) => position > index && run.length === open.length,
    );
    if (closeIndex === -1) {
      index += 1;
      continue;
    }
    const close = runs[closeIndex];
    if (close !== undefined) {
      masked = blank(masked, open.start, close.start + close.length);
    }
    index = closeIndex + 1;
  }
  return masked;
}

/** Blanks out HTML comments; `inComment` carries an open comment across lines. */
function maskComments(line: string, inComment: boolean): { masked: string; inComment: boolean } {
  let masked = line;
  // Where the open comment starts on this line (0 when it carries over).
  let from = inComment ? 0 : -1;
  let search = 0;
  for (;;) {
    if (from === -1) {
      from = masked.indexOf('<!--', search);
      if (from === -1) {
        return { masked, inComment: false };
      }
      search = from + '<!--'.length;
    }
    const end = masked.indexOf('-->', search);
    if (end === -1) {
      return { masked: blank(masked, from, masked.length), inComment: true };
    }
    masked = blank(masked, from, end + '-->'.length);
    search = end + '-->'.length;
    from = -1;
  }
}

function headingText(rest: string | undefined): string {
  return (rest ?? '')
    .trim()
    .replace(/(?:^|[ \t]+)#+$/, '')
    .trim();
}

/**
 * Tags each line of a Markdown body (security-design contract 1). Pure; a
 * leading BOM is dropped and CRLF reads as LF. `firstLine` numbers the first
 * line, so a body after front matter keeps its line numbers in the file.
 */
export function scanLines(text: string, firstLine = 1): ScannedLine[] {
  const lines: ScannedLine[] = [];
  let fence: { char: string; length: number } | undefined;
  let inComment = false;

  normaliseText(text)
    .split('\n')
    .forEach((raw, index) => {
      const number = firstLine + index;
      const code: ScannedLine = { number, raw, kind: 'code', noCode: '', visible: '' };

      if (fence !== undefined) {
        const close = FENCE_CLOSE.exec(raw);
        const marker = close?.[1];
        if (marker !== undefined && marker[0] === fence.char && marker.length >= fence.length) {
          fence = undefined;
        }
        lines.push(code);
        return;
      }

      const open = FENCE_OPEN.exec(raw);
      const marker = open?.[1];
      if (marker !== undefined && !(marker[0] === '`' && (open?.[2] ?? '').includes('`'))) {
        fence = { char: marker.charAt(0), length: marker.length };
        lines.push(code);
        return;
      }

      const noCode = maskInlineCode(raw);
      const comments = maskComments(noCode, inComment);
      inComment = comments.inComment;
      const visible = comments.masked;

      const atx = ATX.exec(visible);
      const hashes = atx?.[1];
      if (hashes !== undefined) {
        lines.push({
          number,
          raw,
          kind: 'heading',
          level: hashes.length,
          heading: headingText(atx?.[2]),
          noCode,
          visible,
        });
        return;
      }

      const previous = lines.at(-1);
      const underline = SETEXT.exec(visible)?.[1];
      if (underline !== undefined && previous?.kind === 'prose' && previous.visible.trim() !== '') {
        lines.push({
          number,
          raw,
          kind: 'setext-underline',
          level: underline.startsWith('=') ? 1 : 2,
          heading: previous.visible.trim(),
          noCode,
          visible,
        });
        return;
      }

      lines.push({ number, raw, kind: 'prose', noCode, visible });
    });

  return lines;
}
