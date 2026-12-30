/**
 * Markdown helpers for the GitHub profile README (u7 BR1.8 to BR1.10,
 * NFR6.14). Every value from brand data or the writing is written as one line
 * of literal text: nothing it holds can become a link, an image, HTML, a
 * heading or a list. Pure. `oneLine`, `escapeText` and `siteBase` live in
 * `src/lib/text/markdown.ts`, shared with U8, and are re-exported here so
 * U7's callers import as before (u8 TS-U8-4, NFR10.32).
 */

export { escapeText, oneLine, siteBase, type SiteBase } from '../text/markdown.ts';

/**
 * Escapes what would make a value that starts a line into a heading, a list
 * or a quote: a leading `#`, `-`, `+` or `>`, and the `.` or `)` after a
 * leading number.
 */
export function escapeLineStart(value: string): string {
  if (/^[#\-+>]/.test(value)) {
    return `\\${value}`;
  }
  return value.replace(/^(\d+)([.)])/, (_match, digits: string, mark: string) => {
    return `${digits}\\${mark}`;
  });
}

/** The URL's serialised form with `(` and `)` percent-encoded, so it cannot end a Markdown link. */
export function encodeTarget(url: string): string {
  let serialised: string;
  try {
    serialised = new URL(url).href;
  } catch {
    serialised = encodeURI(url);
  }
  return serialised.replace(/\(/g, '%28').replace(/\)/g, '%29');
}

/** BR1.9: a link when there is a target, otherwise the plain label. The label must already be escaped. */
export function linkOrText(label: string, target: string | undefined): string {
  return target === undefined ? label : `[${label}](${encodeTarget(target)})`;
}
