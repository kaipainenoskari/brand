import { execFileSync } from 'node:child_process';
import { REPO_URL } from '../../src/lib/receipts/link.ts';
import { THREAD_PAGES } from './diagrams.ts';
import type { PageDoc, Problem, VerifyContext } from './types.ts';

/**
 * The raw-text rules (U1, kept): no script, no style, no plain email and no
 * `mailto:`. They read the raw text, because that is exactly what the CSP
 * sees. U1's functions are moved here verbatim, with the same messages, and
 * `scripts/verify-built.ts` re-exports them.
 */

const REPO_PATTERN = REPO_URL.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
export const RECORD_LINK = new RegExp(`^${REPO_PATTERN}/(blob|tree)/[0-9a-f]{40}/(.+)$`);

/** Is the path, or (for a folder) anything under it, in the tracked list? */
export function isTracked(tracked: readonly string[], repoPath: string, folder: boolean): boolean {
  return folder
    ? tracked.some((file) => file.startsWith(`${repoPath}/`))
    : tracked.includes(repoPath);
}

function decodeEntities(text: string): string {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#(?:39|x27);/gi, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function fromCodePoint(code: number): string {
  return Number.isInteger(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
}

/**
 * Normalises a page for the email checks (security-design contract 2): every
 * numeric entity (so `&#64;` and `&#x40;` in any case), `&commat;` and the
 * usual named entities are decoded, then the text is lower-cased.
 */
export function normaliseForEmail(html: string): string {
  return decodeEntities(
    html
      .replace(/&#x([0-9a-f]+);/gi, (_, digits: string) =>
        fromCodePoint(Number.parseInt(digits, 16)),
      )
      .replace(/&#([0-9]+);/g, (_, digits: string) => fromCodePoint(Number.parseInt(digits, 10)))
      .replace(/&commat;/gi, '@'),
  )
    .replace(/%40/g, '@')
    .toLowerCase();
}

function textContent(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
}

function attribute(tag: string, name: string): string | undefined {
  const match = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(tag);
  if (match === null) {
    return undefined;
  }
  return decodeEntities(match[1] ?? match[2] ?? '');
}

/** The one script tag a page with the thread may hold, exactly as Astro writes it. */
const THREAD_SCRIPT = /<script type="module" src="\/_astro\/[\w.-]+\.js"><\/script>/;

/** Any script but the thread's own, once, on a page that carries the thread. */
export function strayScript(html: string, threaded: boolean): boolean {
  return /<script/i.test(threaded ? html.replace(THREAD_SCRIPT, '') : html);
}

/**
 * The checks that run on every built page: no other script, no inline style, no
 * plain email and no `mailto:`. Returns the problems; empty means it passes.
 */
export function verifyPage(html: string, context: VerifyContext, threaded = false): string[] {
  const problems: string[] = [];

  if (strayScript(html, threaded)) {
    problems.push('The page contains a <script> tag');
  }
  if (/<style[\s>]/i.test(html)) {
    problems.push('The page contains a <style> element');
  }
  if (/<[^>]+\sstyle\s*=/i.test(html)) {
    problems.push('The page contains a style= attribute');
  }

  const normalised = normaliseForEmail(html);
  const plainEmail = context.plainEmail.trim().toLowerCase();
  if (plainEmail === '') {
    problems.push('No plain email address was given to check against');
  } else if (normalised.includes(plainEmail)) {
    problems.push('The page contains the email address in its plain form');
  }
  if (normalised.includes('mailto:')) {
    problems.push('The page contains a mailto: link');
  }

  return problems;
}

/**
 * Checks the built homepage. `files` lists every file in dist/ (any path form).
 * Runs the every-page checks plus the homepage's h1 and receipt-link checks.
 */
export function verifyHtml(
  html: string,
  files: readonly string[],
  context: VerifyContext,
): string[] {
  const problems = verifyPage(html, context, true);

  const jsFiles = files.filter(
    (file) => /\.m?js$/i.test(file) && !/(?:^|[\\/])_astro[\\/][^\\/]+$/.test(file),
  );
  if (jsFiles.length > 0) {
    problems.push(`dist/ contains JavaScript files: ${jsFiles.join(', ')}`);
  }

  const headings = [...html.matchAll(/<h1(?:\s[^>]*)?>([\s\S]*?)<\/h1>/gi)];
  if (headings.length !== 1) {
    problems.push(`The page has ${headings.length} <h1> elements; expected exactly 1`);
  } else {
    const text = textContent(headings[0]?.[1] ?? '');
    if (text !== context.identityLine) {
      problems.push(
        `The <h1> is ${JSON.stringify(text)}; expected the identity line ${JSON.stringify(context.identityLine)}`,
      );
    }
  }

  const links = [...html.matchAll(/<a\s[^>]*>/gi)]
    .map((match) => match[0])
    .filter((tag) => attribute(tag, 'data-testid') === 'receipt-link');
  if (links.length === 0) {
    problems.push('The page has no receipt link');
  }
  const untracked: string[] = [];
  for (const tag of links) {
    const href = attribute(tag, 'href') ?? '';
    const match = RECORD_LINK.exec(href);
    if (match === null) {
      problems.push(
        `Receipt link ${JSON.stringify(href)} does not start with ${REPO_URL}/blob/<commit>/ or ${REPO_URL}/tree/<commit>/`,
      );
      continue;
    }
    const folder = match[1] === 'tree';
    const repoPath = match[2] ?? '';
    const exists = folder ? (context.dirExists ?? (() => false)) : context.fileExists;
    if (repoPath.split('/').includes('..') || !exists(repoPath)) {
      problems.push(
        `Receipt link ${JSON.stringify(href)} points at ${repoPath}, which does not exist in the repo`,
      );
      continue;
    }
    if (Array.isArray(context.tracked) && !isTracked(context.tracked, repoPath, folder)) {
      untracked.push(repoPath);
    }
  }

  if (context.tracked === null) {
    context.notify?.(
      'verify:built: notice: git ls-files failed; checked only that each record link exists in the working tree',
    );
  }
  if (untracked.length > 0) {
    const line = `Receipt links point at paths git does not track: ${[...new Set(untracked)].join(', ')}`;
    if (context.ci === true) {
      problems.push(line);
    } else {
      context.notify?.(
        `verify:built: warning: ${line} (they must be committed before the site goes live)`,
      );
    }
  }

  return problems;
}

/** The tracked files from `git ls-files -z`, or null when git fails (no `.git`, no git). */
export function trackedFiles(
  run: () => string = () =>
    execFileSync('git', ['ls-files', '-z'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }),
): string[] | null {
  try {
    return run()
      .split('\0')
      .filter((path) => path !== '');
  } catch {
    return null;
  }
}

/**
 * The raw rules as `Problem`s (security-design "Every check"): `script`,
 * `style`, `email` and `mailto`. The email check also looks at the page with
 * every whitespace run removed, so an address split across lines is found.
 */
export function rawProblems(
  doc: Pick<PageDoc, 'page' | 'html'>,
  context: VerifyContext,
): Problem[] {
  const problems: Problem[] = [];
  const add = (check: string, message: string) => problems.push({ page: doc.page, check, message });
  const { html } = doc;

  if (strayScript(html, THREAD_PAGES.has(doc.page))) {
    add('script', 'the page contains a <script> tag');
  }
  if (/<style[\s>]/i.test(html)) {
    add('style', 'the page contains a <style> element');
  }
  if (/<[^>]+\sstyle\s*=/i.test(html)) {
    add('style', 'the page contains a style= attribute');
  }

  const normalised = normaliseForEmail(html);
  const plainEmail = context.plainEmail.trim().toLowerCase();
  if (plainEmail === '') {
    add('email', 'no plain email address was given to check against');
  } else if (
    normalised.includes(plainEmail) ||
    normalised.replace(/\s+/g, '').includes(plainEmail.replace(/\s+/g, ''))
  ) {
    add('email', 'the page contains the email address in its plain form');
  }
  if (normalised.replace(/\s+/g, '').includes('mailto:')) {
    add('mailto', 'the page contains a mailto: link');
  }
  return problems;
}
