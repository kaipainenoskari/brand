import { pageId } from '../site/page-id.ts';
import { README_HEADINGS } from './copy.ts';
import type { LinkTarget } from './types.ts';

/**
 * Comparing, cleaning and the README reader (u9 BR2.1, BR10.4, NFR6.20,
 * NFR6.21, NFR13.10). Everything launch prints passes `safeLine`; every value
 * quoted from a file passes `quote` first, which masks before it cuts, so a
 * cut can never leave half an address. Pure.
 */

/** Text as a reader sees it: runs of white space become one space, the ends are trimmed. */
export function normalise(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

const ESC = 0x1b;
const CSI = 0x9b;
const BEL = 0x07;
/** The letters that open a text-carrying escape sequence: OSC, DCS, SOS, PM, APC. */
const STRING_STARTS = [']', 'P', 'X', '^', '_'];

function codeAt(chars: readonly string[], index: number): number {
  return chars[index]?.codePointAt(0) ?? -1;
}

function between(code: number, low: number, high: number): boolean {
  return code >= low && code <= high;
}

/** The index after a control sequence whose parameters start at `start`. */
function afterControlSequence(chars: readonly string[], start: number): number {
  let index = start;
  while (between(codeAt(chars, index), 0x20, 0x3f)) {
    index += 1;
  }
  return between(codeAt(chars, index), 0x40, 0x7e) ? index + 1 : start;
}

/** The index after a text-carrying sequence, or `start` when nothing closes it. */
function afterStringSequence(chars: readonly string[], start: number): number {
  for (let index = start; index < chars.length; index += 1) {
    const code = codeAt(chars, index);
    if (code === BEL) {
      return index + 1;
    }
    if (code === ESC) {
      return chars[index + 1] === '\\' ? index + 2 : start;
    }
  }
  return start;
}

/** The index of the first character after the escape sequence that starts at `start`. */
function afterEscape(chars: readonly string[], start: number): number {
  if (codeAt(chars, start) === CSI) {
    return afterControlSequence(chars, start + 1);
  }
  const next = chars[start + 1];
  if (next === '[') {
    return afterControlSequence(chars, start + 2);
  }
  if (next !== undefined && STRING_STARTS.includes(next)) {
    return afterStringSequence(chars, start + 2);
  }
  let index = start + 1;
  while (between(codeAt(chars, index), 0x20, 0x2f)) {
    index += 1;
  }
  return between(codeAt(chars, index), 0x30, 0x7e) ? index + 1 : start + 1;
}

function withoutEscapes(text: string): string[] {
  const chars = [...text];
  const kept: string[] = [];
  let index = 0;
  while (index < chars.length) {
    const code = codeAt(chars, index);
    if (code === ESC || code === CSI) {
      index = afterEscape(chars, index);
    } else {
      kept.push(chars[index] ?? '');
      index += 1;
    }
  }
  return kept;
}

/** A line break of any kind, or a tab. */
function isBreak(code: number): boolean {
  return code === 0x09 || code === 0x0a || code === 0x0d || code === 0x2028 || code === 0x2029;
}

/**
 * Control characters, text-direction controls, and the marks that take no
 * room and so could hide inside an address.
 */
function isHidden(code: number): boolean {
  return (
    code < 0x20 ||
    between(code, 0x7f, 0x9f) ||
    between(code, 0x202a, 0x202e) ||
    between(code, 0x2066, 0x2069) ||
    [0x061c, 0x200b, 0x200e, 0x200f, 0x2060, 0xfeff].includes(code)
  );
}

/**
 * One safe line, in this order: terminal escape sequences go; line breaks
 * and tabs become a space; hidden characters go; `@` between two characters
 * becomes `(at)`. Cleaning twice changes nothing.
 */
export function clean(text: string): string {
  const visible: string[] = [];
  let afterReturn = false;
  for (const char of withoutEscapes(text)) {
    const code = char.codePointAt(0) ?? 0;
    if (isBreak(code)) {
      if (!(afterReturn && code === 0x0a)) {
        visible.push(' ');
      }
    } else if (!isHidden(code)) {
      visible.push(char);
    }
    afterReturn = code === 0x0d;
  }
  const solid = (char: string | undefined) => char !== undefined && char.trim() !== '';
  return visible
    .map((char, index) =>
      char === '@' && solid(visible[index - 1]) && solid(visible[index + 1]) ? '(at)' : char,
    )
    .join('');
}

/** The most characters of a quoted value that are printed (BR10.4). */
export const QUOTE_LENGTH = 80;

/** A value for a message: cleaned first, then cut, so an emoji or an address is never split open. */
export function quote(value: string): string {
  const chars = [...clean(value)];
  return chars.length > QUOTE_LENGTH
    ? `${chars.slice(0, QUOTE_LENGTH).join('')}\u2026`
    : chars.join('');
}

/** Matches the root folder in any spelling, with the rest of the path that follows it. */
function rootPattern(root: string): RegExp | undefined {
  if (!/^(?:[a-z]:)?[\\/]/i.test(root)) {
    return undefined;
  }
  const segments = root.split(/[\\/]+/).filter((segment) => segment !== '');
  if (segments.length === 0) {
    return undefined;
  }
  const escaped = segments.map((segment) => segment.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&'));
  const start = /^[a-z]:/i.test(root) ? '' : '[\\\\/]{1,2}';
  return new RegExp(
    `(?:file:/{2,3})?${start}${escaped.join('[\\\\/]{1,2}')}(?:[\\\\/]{1,2}([^\\s'"]*)|(?![\\w-]))`,
    'gi',
  );
}

/** One line ready to print: the repository folder removed, then cleaned. Cuts nothing. */
export function safeLine(text: string, root: string): string {
  const pattern = rootPattern(root);
  const local =
    pattern === undefined
      ? text
      : text.replace(pattern, (_match, rest: string | undefined) =>
          rest === undefined || rest === '' ? '.' : rest.replace(/\\+/g, '/'),
        );
  return clean(local);
}

/** An error's message only: never its stack or its cause. */
export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function urlText(value: string): string {
  try {
    return new URL(value).href.replace(/\(/g, '%28').replace(/\)/g, '%29');
  } catch {
    return value;
  }
}

/** Two addresses are the same after `URL` reads them; other text is compared as text. */
export function sameUrl(found: string, expected: string): boolean {
  return urlText(found) === urlText(expected);
}

/** The page and anchor a site path such as `/work#loop` names. */
export function siteTarget(href: string): LinkTarget {
  const [path = '', anchor = ''] = href.split('#', 2);
  return { page: pageId(path), anchor: anchor === '' ? null : anchor };
}

/** True when a found link leads to the page and anchor of `expectedHref` (BR4.1). */
export function sameTarget(found: LinkTarget | null, expectedHref: string): boolean {
  const expected = siteTarget(expectedHref);
  return found !== null && found.page === expected.page && found.anchor === expected.anchor;
}

export interface ReadmeLink {
  text: string;
  href: string;
}

/** One line of the README's proof block; `link` is the link that ends it. */
export interface ReadmeLine {
  label: string;
  link: ReadmeLink | null;
}

export interface ReadmeFacts {
  identity: string | null;
  now: string | null;
  claims: ReadmeLine[];
  contact: ReadmeLink[];
}

/** Removes the backslash before a punctuation character. Entities stay as written. */
function withoutBackslashes(text: string): string {
  return text.replace(/\\([!-/:-@[-`{-~])/g, '$1');
}

/** Every link in a line. An escaped character is passed over, so an escaped `[` opens none. */
function linksIn(line: string): (ReadmeLink & { end: number })[] {
  const links: (ReadmeLink & { end: number })[] = [];
  for (const match of line.matchAll(/\\.|\[((?:\\.|[^\]\\])*)\]\(([^)\s]*)\)/g)) {
    if (match[2] !== undefined) {
      links.push({
        text: normalise(withoutBackslashes(match[1] ?? '')),
        href: match[2],
        end: match.index + match[0].length,
      });
    }
  }
  return links;
}

/** The first run of text lines, or null when a heading comes first. */
function firstParagraph(lines: readonly string[]): string | null {
  const start = lines.findIndex((line) => line.trim() !== '');
  if (start === -1 || /^#{1,6}\s/.test(lines[start] ?? '')) {
    return null;
  }
  const rest = lines.slice(start);
  const end = rest.findIndex((line) => line.trim() === '');
  return normalise(withoutBackslashes(rest.slice(0, end === -1 ? undefined : end).join(' ')));
}

/** The lines under `## <heading>`, up to the next heading of its level or higher. */
function sectionLines(lines: readonly string[], heading: string): string[] {
  const start = lines.findIndex((line) => line.trimEnd() === `## ${heading}`);
  if (start === -1) {
    return [];
  }
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => /^#{1,2}\s/.test(line));
  return end === -1 ? rest : rest.slice(0, end);
}

function claimLine(line: string): ReadmeLine[] {
  const match = /^- \*\*((?:\\.|[^*\\])+)\*\*:/.exec(line);
  if (match === null) {
    return [];
  }
  const text = line.trimEnd();
  const last = linksIn(text).at(-1);
  const link =
    last === undefined || last.end !== text.length ? null : { text: last.text, href: last.href };
  return [{ label: normalise(withoutBackslashes(match[1] ?? '')), link }];
}

/** What launch compares in `out/github/README.md`, as a reader sees it (BR2.2, BR2.3, BR4.2, BR5.2). */
export function readReadme(text: string): ReadmeFacts {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const title = lines.findIndex((line) => /^# /.test(line));
  return {
    identity: title === -1 ? null : firstParagraph(lines.slice(title + 1)),
    now: firstParagraph(sectionLines(lines, README_HEADINGS.now)),
    claims: sectionLines(lines, README_HEADINGS.proof).flatMap(claimLine),
    contact: sectionLines(lines, README_HEADINGS.contact)
      .flatMap(linksIn)
      .map((link) => ({ text: link.text, href: link.href })),
  };
}
