import type { Problem } from './types.ts';
import { SITE } from './types.ts';

/**
 * The stylesheet scans (NFR3.1, NFR12.1, NFR6.7, NFR4.2): no motion, no
 * gradient or backdrop filter, nothing loaded off the site, and the 44 by
 * 44 px touch target of the header and footer links. Comments are stripped
 * first, so a banned word inside a comment is not a failure.
 */

export function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

const MOTION: [RegExp, string][] = [
  [/@(?:-[a-z]+-)?keyframes\b/i, '@keyframes'],
  [/(?:^|[;{\s])(?:-[a-z]+-)?animation(?:-[a-z-]+)?\s*:/i, 'animation'],
  [/(?:^|[;{\s])(?:-[a-z]+-)?transition(?:-[a-z-]+)?\s*:/i, 'transition'],
  [/scroll-behavior\s*:\s*smooth/i, 'scroll-behavior: smooth'],
];

const LOOK: [RegExp, string][] = [
  [/(?:repeating-)?linear-gradient\s*\(/i, 'linear-gradient'],
  [/(?:repeating-)?radial-gradient\s*\(/i, 'radial-gradient'],
  [/(?:repeating-)?conic-gradient\s*\(/i, 'conic-gradient'],
  [/backdrop-filter\s*:/i, 'backdrop-filter'],
];

/** Every `url(...)` and `@import` target in a stylesheet. */
export function cssTargets(css: string): string[] {
  const targets: string[] = [];
  for (const match of css.matchAll(/url\(\s*(['"]?)([^'")]*)\1\s*\)/gi)) {
    targets.push((match[2] ?? '').trim());
  }
  // `@import url(...)` is already counted above; this catches the bare-string form.
  for (const match of css.matchAll(/@import\s+['"]([^'"]+)['"]/gi)) {
    targets.push((match[1] ?? '').trim());
  }
  return targets;
}

export interface CssBlock {
  kind: 'media' | 'keyframes';
  /** The at-rule text before `{`, whitespace collapsed to one space. */
  prelude: string;
  /** The text between the braces. */
  body: string;
  /** 0 for a top-level block. */
  depth: number;
  /** Offsets in the comment-stripped text: the prelude's start, and just after `}`. */
  start: number;
  end: number;
}

export interface CssBlocks {
  blocks: CssBlock[];
  /** Set when the braces do not balance: the offset of the stray `}` or the unclosed `{`. */
  error?: { offset: number };
}

interface OpenBlock {
  prelude: string;
  start: number;
  bodyStart: number;
  open: number;
}

/** The index just after the string that starts at `at`, or the text's end when it is not closed. */
function skipString(text: string, at: number): number {
  const quote = text[at];
  let index = at + 1;
  while (index < text.length && text[index] !== quote) {
    index += text[index] === '\\' ? 2 : 1;
  }
  return index + 1;
}

/**
 * u6 TS-U6-4 (review fix R-01): the block-aware reader. It strips comments,
 * then walks the text once, counting brace depth and ignoring braces inside
 * quoted strings, and returns every `@media` and `@keyframes` block.
 */
export function cssBlocks(css: string): CssBlocks {
  const text = stripComments(css);
  const blocks: CssBlock[] = [];
  const stack: OpenBlock[] = [];
  let boundary = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '"' || char === "'") {
      index = skipString(text, index) - 1;
    } else if (char === ';') {
      boundary = index + 1;
    } else if (char === '{') {
      const raw = text.slice(boundary, index);
      const lead = raw.length - raw.trimStart().length;
      stack.push({
        prelude: raw.trim().replace(/\s+/g, ' '),
        start: boundary + lead,
        bodyStart: index + 1,
        open: index,
      });
      boundary = index + 1;
    } else if (char === '}') {
      const open = stack.pop();
      if (open === undefined) {
        return { blocks, error: { offset: index } };
      }
      const kind = /^@media\b/i.test(open.prelude)
        ? 'media'
        : /^@(?:-[a-z]+-)?keyframes\b/i.test(open.prelude)
          ? 'keyframes'
          : undefined;
      if (kind !== undefined) {
        blocks.push({
          kind,
          prelude: open.prelude,
          body: text.slice(open.bodyStart, index),
          depth: stack.length,
          start: open.start,
          end: index + 1,
        });
      }
      boundary = index + 1;
    }
  }
  const unclosed = stack[0];
  return unclosed === undefined
    ? { blocks: blocks.sort((a, b) => a.start - b.start) }
    : { blocks, error: { offset: unclosed.open } };
}

export function cssFileProblems(path: string, css: string): Problem[] {
  const text = stripComments(css);
  const problems: Problem[] = [];
  const add = (check: string, message: string) =>
    problems.push({ page: SITE, check, message: `dist/${path}: ${message}` });
  for (const [pattern, name] of MOTION) {
    if (pattern.test(text)) add('css-motion', `uses ${name}`);
  }
  for (const [pattern, name] of LOOK) {
    if (pattern.test(text)) add('css-look', `uses ${name}`);
  }
  for (const target of cssTargets(text)) {
    if (/^data:/i.test(target)) {
      add('data-url', `loads a data: URL`);
    } else if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(target)) {
      add('css-offsite', `loads ${target} from another site`);
    }
  }
  return problems;
}

/** The rules of a stylesheet as `[selector, declarations]`, nested blocks flattened. */
export function cssRules(css: string): [string, string][] {
  const rules: [string, string][] = [];
  for (const match of stripComments(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    rules.push([(match[1] ?? '').trim(), match[2] ?? '']);
  }
  return rules;
}

/** The link groups that need a touch target, by the selector that covers every link in the group. */
const TOUCH_GROUPS: [string, string][] = [
  ['header', '.site-header a'],
  ['footer', '.site-footer a'],
];
/** The value a rule ends up with for a property: the last one it declares, as the browser reads it. */
function lastValue(declarations: string, property: string): string | undefined {
  return declarations
    .split(';')
    .map((declaration) => declaration.split(':'))
    .filter(([name]) => name?.trim().toLowerCase() === property)
    .at(-1)?.[1]
    ?.trim()
    .toLowerCase();
}

/** A stylesheet without its `@media` blocks: a rule inside one holds only on some screens. */
function outsideMedia(css: string): string {
  const text = stripComments(css);
  return cssBlocks(css)
    .blocks.filter((block) => block.kind === 'media' && block.depth === 0)
    .reduceRight((rest, block) => rest.slice(0, block.start) + rest.slice(block.end), text);
}

function isTouchTarget(declarations: string): boolean {
  const display = lastValue(declarations, 'display');
  return (
    lastValue(declarations, 'min-height') === '44px' &&
    lastValue(declarations, 'min-width') === '44px' &&
    // An inline box ignores both minimums.
    display !== undefined &&
    /^(?:inline-)?(?:flex|block|grid)$/.test(display)
  );
}

/**
 * NFR4.2, NFR2.5 (static part of A16): one rule on the header links and one on
 * the footer links ends with `min-height: 44px`, `min-width: 44px` and a
 * `display` that obeys them, on every screen size. The selector must cover the
 * whole group: `.site-nav a` misses the name link, and `.site-header a:hover`
 * holds only while hovered.
 */
export function touchTargetProblems(css: ReadonlyMap<string, string>): Problem[] {
  const rules = [...css.values()].flatMap((text) => cssRules(outsideMedia(text)));
  return TOUCH_GROUPS.filter(
    ([, wanted]) =>
      !rules.some(
        ([list, declarations]) =>
          list.split(',').some((item) => item.trim().replace(/\s+/g, ' ') === wanted) &&
          isTouchTarget(declarations),
      ),
  ).map(([group]) => ({
    page: SITE,
    check: 'touch-target',
    message: `no stylesheet gives the ${group} links a box of min-height: 44px and min-width: 44px`,
  }));
}

export function cssProblems(css: ReadonlyMap<string, string>): Problem[] {
  return [
    ...[...css].flatMap(([path, text]) => cssFileProblems(path, text)),
    ...touchTargetProblems(css),
  ];
}
