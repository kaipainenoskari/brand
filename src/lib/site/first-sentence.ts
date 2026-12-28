/**
 * A finding's first sentence (BR4.4): the text up to and including the first
 * `.`, `!` or `?` that is followed by whitespace and then an upper-case
 * letter, a digit or a quote, or by the end of the text. Text inside double
 * quotes or brackets never ends it, so "The section says "None", but ..."
 * runs on past the quote. Whitespace runs collapse to one space. With no end,
 * the whole text is returned. Pure; it never throws.
 */

const ENDS = new Set(['.', '!', '?']);
const OPENERS = new Set(['(', '[', '{']);
const CLOSERS = new Set([')', ']', '}']);
const DOUBLE_QUOTES = new Set(['"', '\u201c', '\u201d']);
/** What may start the next sentence: an upper-case letter, a digit or a quote. */
const NEXT_START = /^[\p{Lu}\p{N}"'\u201c\u2018]/u;

export function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export function firstSentence(text: string): string {
  const collapsed = collapseWhitespace(text);
  let inQuote = false;
  let depth = 0;
  for (let index = 0; index < collapsed.length; index += 1) {
    const char = collapsed.charAt(index);
    if (DOUBLE_QUOTES.has(char)) {
      inQuote = !inQuote;
    } else if (OPENERS.has(char)) {
      depth += 1;
    } else if (CLOSERS.has(char)) {
      depth = Math.max(0, depth - 1);
    } else if (ENDS.has(char) && !inQuote && depth === 0) {
      const rest = collapsed.slice(index + 1);
      if (rest === '' || (rest.startsWith(' ') && NEXT_START.test(rest.slice(1)))) {
        return collapsed.slice(0, index + 1);
      }
    }
  }
  return collapsed;
}
