/**
 * Markdown text helpers shared by the GitHub profile (U7) and the LinkedIn
 * checklist (U8): one-line text, inline and bare-URL escaping, and the site
 * origin rule (u7 BR1.8, BR1.10). Moved unchanged from
 * `src/lib/github/markdown.ts` so neither profile library depends on the other
 * (u8 TS-U8-4, ADR-005). Pure; imports only `DRAFT_PREFIX`.
 */

import { DRAFT_PREFIX } from '../brand/schema.ts';

/** Line breaks become one space; spaces at both ends are dropped. */
export function oneLine(value: string): string {
  return value.replace(/\r\n|\r|\n/g, ' ').trim();
}

/** The characters BR1.10 escapes anywhere in a value. */
const INLINE_SPECIAL = /[\\`*_[\]<>&~|]/g;
/** A URL scheme a renderer would turn into an autolink. */
const BARE_SCHEME = /\b(https?|ftp):\/\//gi;
/** A `www.` start a renderer would turn into an autolink. */
const BARE_WWW = /\b(www)\./gi;

/**
 * Backslash-escapes `\` `` ` `` `*` `_` `[` `]` `<` `>` `&` `~` and `|`, and
 * keeps bare URLs from becoming links (`https\://`, `www\.`). Line breaks
 * are left alone; use `oneLine` first.
 */
export function escapeText(value: string): string {
  return value
    .replace(INLINE_SPECIAL, (match) => `\\${match}`)
    .replace(BARE_SCHEME, (_match, scheme: string) => `${scheme}\\://`)
    .replace(BARE_WWW, (_match, www: string) => `${www}\\.`);
}

export type SiteBase =
  { kind: 'origin'; origin: string } | { kind: 'draft' } | { kind: 'not-origin'; value: string };

/**
 * BR1.8: `links.site` is usable as a link base only when it is an https
 * origin with an empty or `/` path, no query and no fragment. The origin has
 * no trailing slash, so a joined path never holds `//`.
 */
export function siteBase(site: string): SiteBase {
  if (site.startsWith(DRAFT_PREFIX)) {
    return { kind: 'draft' };
  }
  let url: URL;
  try {
    url = new URL(site);
  } catch {
    return { kind: 'not-origin', value: site };
  }
  const plain =
    url.protocol === 'https:' &&
    (url.pathname === '' || url.pathname === '/') &&
    url.username === '' &&
    url.password === '' &&
    !site.includes('?') &&
    !site.includes('#');
  return plain ? { kind: 'origin', origin: url.origin } : { kind: 'not-origin', value: site };
}
