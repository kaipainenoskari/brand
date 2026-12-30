import { attr, byName, distPath } from './page.ts';
import { gzipSize, pageCssBytes, type PageSummary } from './report.ts';
import type { PageDoc, Problem, SiteFiles, VerifyContext } from './types.ts';
import { SITE } from './types.ts';

/**
 * The page budgets (NFR1.3, NFR1.6; performance-design "Budgets"). Sizes are
 * the files in `dist/`, HTML and scripts gzipped at level 9, CSS raw. The HTML
 * and script limits are Oskari's of 2026-12-28 (home loop story design).
 */

export const HTML_GZIP_LIMIT = 100 * 1024;
/** Every script on the site together, gzipped. */
export const SCRIPT_GZIP_LIMIT = 20 * 1024;
export const CSS_LIMIT = 20 * 1024;
export const PAGE_TOTAL_LIMIT = 200 * 1024;

function sizeOf(site: Pick<SiteFiles, 'files'>, path: string | undefined): number {
  return path === undefined ? 0 : (site.files.find((file) => file.path === path)?.size ?? 0);
}

/** The font a page preloads, by its `dist/` path. */
export function preloadedFonts(doc: PageDoc): string[] {
  return byName(doc.tree, 'link')
    .filter(
      (link) =>
        (attr(link, 'rel') ?? '').split(/\s+/).includes('preload') && attr(link, 'as') === 'font',
    )
    .map((link) => distPath(doc.file, attr(link, 'href') ?? ''))
    .filter((path): path is string => path !== undefined);
}

/** The largest file of each `<picture>`, counted once per picture. */
export function pictureBytes(doc: PageDoc, site: Pick<SiteFiles, 'files'>): number {
  let total = 0;
  for (const picture of byName(doc.tree, 'picture')) {
    const urls = [...byName(picture, 'source'), ...byName(picture, 'img')].flatMap((element) => [
      ...(attr(element, 'srcset') ?? '')
        .split(',')
        .map((entry) => entry.trim().split(/\s+/)[0] ?? ''),
      attr(element, 'src') ?? '',
    ]);
    const sizes = urls
      .filter((url) => url !== '')
      .map((url) => sizeOf(site, distPath(doc.file, url)));
    total += Math.max(0, ...sizes);
  }
  return total;
}

/** The gzipped size of the scripts a page loads, with the files those import. */
export function scriptBytes(doc: PageDoc, site: Pick<SiteFiles, 'js'>): number {
  const wanted = byName(doc.tree, 'script').map((script) =>
    distPath(doc.file, attr(script, 'src') ?? ''),
  );
  const loaded = new Map<string, string>();
  for (const path of wanted) {
    const text = path === undefined ? undefined : site.js?.get(path);
    if (path === undefined || text === undefined || loaded.has(path)) continue;
    loaded.set(path, text);
    // Astro puts what two pages share in a file of its own, next to theirs.
    for (const match of text.matchAll(/(?:from|import)\s*["']\.\/([\w.-]+\.js)["']/g)) {
      wanted.push(`_astro/${match[1] ?? ''}`);
    }
  }
  return [...loaded.values()].reduce((sum, text) => sum + gzipSize(text), 0);
}

export function pageSummary(doc: PageDoc, site: SiteFiles): PageSummary {
  const htmlGzip = gzipSize(doc.html);
  const css = pageCssBytes(doc, site);
  const fonts = preloadedFonts(doc).reduce((sum, path) => sum + sizeOf(site, path), 0);
  const total = htmlGzip + css + fonts + scriptBytes(doc, site) + pictureBytes(doc, site);
  return { page: doc.page, htmlGzip, css, total };
}

export interface Limits {
  htmlGzip: number;
  css: number;
  total: number;
}

export const LIMITS: Limits = {
  htmlGzip: HTML_GZIP_LIMIT,
  css: CSS_LIMIT,
  total: PAGE_TOTAL_LIMIT,
};

/** A size equal to its limit passes; one byte over fails. */
export function budgetProblems(doc: PageDoc, site: SiteFiles, limits: Limits = LIMITS): Problem[] {
  const summary = pageSummary(doc, site);
  const problems: Problem[] = [];
  const add = (check: string, message: string) => problems.push({ page: doc.page, check, message });
  if (summary.htmlGzip > limits.htmlGzip) {
    add(
      'html-size',
      `the HTML is ${summary.htmlGzip} bytes gzipped; the limit is ${limits.htmlGzip}`,
    );
  }
  if (summary.css > limits.css) {
    add('css-size', `the linked CSS is ${summary.css} bytes; the limit is ${limits.css}`);
  }
  if (summary.total > limits.total) {
    add('page-total', `the page totals ${summary.total} bytes; the limit is ${limits.total}`);
  }
  return problems;
}

/**
 * NFR1.6: the site's only scripts are the ones Astro builds into `_astro/`,
 * small together, and they hold no address, no email and no code from text.
 */
export function scriptProblems(
  site: Pick<SiteFiles, 'files' | 'js'>,
  context: Pick<VerifyContext, 'plainEmail'>,
): Problem[] {
  const problems: Problem[] = [];
  const add = (message: string) => problems.push({ page: SITE, check: 'script-file', message });
  let total = 0;
  for (const { path } of site.files.filter((file) => /\.m?js$/i.test(file.path))) {
    const text = site.js?.get(path);
    if (!SCRIPT_PATH.test(path)) add(`dist/${path} is a JavaScript file outside _astro/`);
    if (text === undefined) {
      add(`dist/${path} was not read`);
      continue;
    }
    total += gzipSize(text);
    const email = context.plainEmail.trim().toLowerCase();
    if (/mailto:/i.test(text) || (email !== '' && text.toLowerCase().includes(email))) {
      add(`dist/${path} holds an email address`);
    }
    if (/(?:https?|wss?):\/\//i.test(text)) add(`dist/${path} names another site`);
    if (/\beval\s*\(|\bnew\s+Function\b/.test(text)) add(`dist/${path} makes code from text`);
  }
  if (total > SCRIPT_GZIP_LIMIT) {
    add(`the scripts are ${total} bytes gzipped; the limit is ${SCRIPT_GZIP_LIMIT}`);
  }
  return problems;
}

const SCRIPT_PATH = /^_astro\/[\w.-]+\.js$/;
