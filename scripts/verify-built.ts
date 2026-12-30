/**
 * Built-page check (u1 functional-spec W3 step 5, NFR10.2, CSP; u2 W4, NFR6.2;
 * u5 W5, BR2.5, BR6.1): `bun run verify:built`.
 *
 * `verifyBuilt` keeps U1's behaviour: every page fails on a script other than
 * the thread's own on `/` and `/work`, an
 * inline style, the plain email address or a `mailto:` link, and the homepage
 * also on a wrong h1 or a broken receipt link. `verifyBuiltProblems` runs
 * every U5 check module under `scripts/verify/` on every page, and `main`
 * uses it.
 */
import { existsSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { loadBrandData } from '../src/lib/brand/load.ts';
import { loadReceiptsExport } from '../src/lib/receipts/load.ts';
import { a11yProblems } from './verify/a11y.ts';
import { assetProblems } from './verify/assets.ts';
import { budgetProblems, pageSummary, scriptProblems } from './verify/budgets.ts';
import { cssProblems } from './verify/css.ts';
import { diagramProblems } from './verify/diagrams.ts';
import { linkProblems } from './verify/links.ts';
import { notFoundProblems } from './verify/not-found.ts';
import { listSiteFiles, loadSite } from './verify/page.ts';
import { rawProblems, trackedFiles, verifyHtml, verifyPage } from './verify/raw.ts';
import { recordLinksAcross } from './verify/record-links.ts';
import { formatProblems, summaryLine } from './verify/report.ts';
import { shownProblems } from './verify/shown.ts';
import type { Problem, SiteFiles, VerifyContext } from './verify/types.ts';

export {
  isTracked,
  normaliseForEmail,
  trackedFiles,
  verifyHtml,
  verifyPage,
} from './verify/raw.ts';
export type { Problem, VerifyContext } from './verify/types.ts';

const HOMEPAGE = 'index.html';
const WORK = 'work/index.html';
export const SHOWN_NUMBERS_PATH = '.astro/shown-numbers.json';
export const BUILD_FIRST = 'run `bun run build` first';

async function defaultContext(): Promise<VerifyContext> {
  const brand = await loadBrandData();
  return {
    identityLine: brand.data.profile.identityLine,
    plainEmail: brand.plainEmail,
    fileExists: (repoPath) => existsSync(repoPath) && statSync(repoPath).isFile(),
    dirExists: (repoPath) => existsSync(repoPath) && statSync(repoPath).isDirectory(),
    tracked: trackedFiles(),
    ci: process.env['GITHUB_SHA'] !== undefined || process.env['VERCEL'] !== undefined,
    notify: (line) => console.warn(line),
  };
}

/**
 * U1's check, unchanged: every `.html` file under `distDir`, recursively
 * (security-design contract 1). Each problem is prefixed with the page's path.
 */
export async function verifyBuilt(distDir = 'dist', context?: VerifyContext): Promise<string[]> {
  if (!existsSync(join(distDir, HOMEPAGE))) {
    throw new Error(`Cannot read ${distDir}/${HOMEPAGE}; ${BUILD_FIRST}`);
  }
  const files = (await listSiteFiles(distDir)).map((file) => file.path);
  const pages = files.filter((file) => /\.html$/i.test(file)).sort();
  const checked = context ?? (await defaultContext());

  const problems: string[] = [];
  for (const page of pages) {
    const html = await readFile(join(distDir, page), 'utf8');
    const found =
      page === HOMEPAGE
        ? verifyHtml(html, files, checked)
        : verifyPage(html, checked, page === WORK);
    problems.push(...found.map((problem) => `${page}: ${problem}`));
  }
  return problems;
}

/** Every per-page and site-wide check over a loaded `dist/`. */
export async function checkSite(site: SiteFiles, context: VerifyContext): Promise<Problem[]> {
  const css =
    context.stylesheets === undefined
      ? site.css
      : new Map(
          [...site.css.keys()].map((path) => [
            path,
            context.stylesheets?.(path) ?? site.css.get(path) ?? '',
          ]),
        );
  const withCss: SiteFiles = { ...site, css };
  return [
    ...site.pages.flatMap((doc) => [
      ...rawProblems(doc, context),
      ...a11yProblems(doc, context),
      ...linkProblems(doc),
      ...budgetProblems(doc, withCss),
    ]),
    ...recordLinksAcross(site.pages, context),
    ...(await shownProblems(site, context)),
    ...notFoundProblems(site.pages),
    ...scriptProblems(site, context),
    ...assetProblems(withCss),
    ...cssProblems(withCss.css),
    ...diagramProblems(withCss),
  ];
}

export interface VerifyResult {
  problems: Problem[];
  summaries: string[];
}

/** Runs every U5 check on `distDir`. Throws "run `bun run build` first" without `dist/index.html`. */
export async function verifyBuiltProblems(
  distDir = 'dist',
  context?: VerifyContext,
): Promise<VerifyResult> {
  if (!existsSync(join(distDir, HOMEPAGE))) {
    throw new Error(`Cannot read ${distDir}/${HOMEPAGE}; ${BUILD_FIRST}`);
  }
  const checked = context ?? (await defaultContext());
  const { site, problems } = await loadSite(distDir);
  return {
    problems: [...problems, ...(await checkSite(site, checked))],
    summaries: site.pages.map((doc) => summaryLine(pageSummary(doc, site))),
  };
}

/** The command: every problem, then one summary line per page; exit code 1 on any problem. */
export async function main(
  distDir = 'dist',
  context?: VerifyContext,
  out: { log: (line: string) => void; error: (line: string) => void } = console,
): Promise<number> {
  try {
    if (!existsSync(SHOWN_NUMBERS_PATH) && context?.shownNumbersPath === undefined) {
      throw new Error(`Cannot read ${SHOWN_NUMBERS_PATH}; ${BUILD_FIRST}`);
    }
    const exported = context?.exportCommit === undefined ? await loadReceiptsExport() : undefined;
    const checked: VerifyContext = {
      ...(context ?? (await defaultContext())),
      shownNumbersPath: context?.shownNumbersPath ?? SHOWN_NUMBERS_PATH,
      exportCommit: context?.exportCommit ?? exported?.commit ?? '',
    };
    const { problems, summaries } = await verifyBuiltProblems(distDir, checked);
    if (problems.length > 0) {
      out.error(
        `verify:built found ${problems.length} problem(s):\n  ${formatProblems(problems).join('\n  ')}`,
      );
      return 1;
    }
    summaries.forEach((line) => out.log(line));
    out.log('verify:built: every page in dist/ passed');
    return 0;
  } catch (error) {
    out.error(`verify:built: ${error instanceof Error ? error.message : String(error)}`);
    return 1;
  }
}

if (import.meta.main) {
  process.exit(await main());
}
