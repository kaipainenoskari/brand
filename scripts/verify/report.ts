import { gzipSync } from 'node:zlib';
import { attr, byName, distPath } from './page.ts';
import type { PageDoc, Problem, SiteFiles } from './types.ts';

/**
 * The check's output (NFR10.15): one `<page>: <check>: <message>` line per
 * problem, sorted by page then check (then message), and one summary line per
 * page so the budget margins stay visible.
 */

export function compareProblems(a: Problem, b: Problem): number {
  return (
    a.page.localeCompare(b.page) ||
    a.check.localeCompare(b.check) ||
    a.message.localeCompare(b.message)
  );
}

export function formatProblem(problem: Problem): string {
  return `${problem.page}: ${problem.check}: ${problem.message}`;
}

export function formatProblems(problems: readonly Problem[]): string[] {
  return [...problems].sort(compareProblems).map(formatProblem);
}

export function gzipSize(html: string): number {
  return gzipSync(Buffer.from(html, 'utf8'), { level: 9 }).length;
}

/** The `dist/` paths of the stylesheets a page links, in order. */
export function pageStylesheets(doc: PageDoc): string[] {
  return byName(doc.tree, 'link')
    .filter((link) => (attr(link, 'rel') ?? '').split(/\s+/).includes('stylesheet'))
    .map((link) => distPath(doc.file, attr(link, 'href') ?? ''))
    .filter((path): path is string => path !== undefined && path !== '');
}

/** The raw CSS bytes a page links, summed. */
export function pageCssBytes(doc: PageDoc, site: SiteFiles): number {
  const sizes = new Map(site.files.map((file) => [file.path, file.size]));
  return pageStylesheets(doc).reduce((sum, path) => sum + (sizes.get(path) ?? 0), 0);
}

export interface PageSummary {
  page: string;
  htmlGzip: number;
  css: number;
  total: number;
}

export function summaryLine(summary: PageSummary): string {
  const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;
  return `${summary.page}: html ${kb(summary.htmlGzip)} gzip, css ${kb(summary.css)}, total ${kb(summary.total)}`;
}
