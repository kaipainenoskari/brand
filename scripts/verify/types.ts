import type { DocumentNode } from 'ultrahtml';

/**
 * The built-page check's shared shapes (u5 logical-components "Built-page
 * check"). Each check is a pure function over a parsed page or over the whole
 * `dist/` listing, returning `Problem`s.
 */

export interface VerifyContext {
  identityLine: string;
  /** The plain address, worked out in memory by the loader; never stored (NFR6.2). */
  plainEmail: string;
  /** True when a repo-relative path exists in the repository. */
  fileExists: (repoPath: string) => boolean;
  /** True when a repo-relative folder exists in the repository (`/tree/` links, R-22). */
  dirExists?: (repoPath: string) => boolean;
  /**
   * The tracked files from `git ls-files`, or null when git failed (no `.git`):
   * then only existence in the working tree is checked, with one notice.
   * Undefined skips the tracked check.
   */
  tracked?: readonly string[] | null;
  /** In CI (`GITHUB_SHA` or `VERCEL` set) an untracked record link fails; locally it warns. */
  ci?: boolean;
  /** Receives the warning and notice lines; they never fail the check. */
  notify?: (line: string) => void;
  /** U5: the shown-numbers list to compare the pages with; the `shown-list` check is skipped without it. */
  shownNumbersPath?: string;
  /** U5: the export's commit, which every `/commit/<sha>` link must name; `commit-link` is skipped without it. */
  exportCommit?: string;
  /** U5: a stylesheet's text by its `dist/`-relative path; defaults to the files read from `dist/`. */
  stylesheets?: (distPath: string) => string | undefined;
}

/** One failed check: `<page>: <check>: <message>` when printed. */
export interface Problem {
  /** The page id (`/`, `/work`, `/404`), or `dist` for a site-wide check. */
  page: string;
  check: string;
  message: string;
}

/** One built page, parsed once. */
export interface PageDoc {
  /** The page id, from `pageId`. */
  page: string;
  /** The page's path in `dist/`, with forward slashes. */
  file: string;
  html: string;
  tree: DocumentNode;
}

export interface SiteFile {
  /** The path in `dist/`, with forward slashes. */
  path: string;
  size: number;
}

/** Everything the site-wide checks read: the listing, the parsed pages and the stylesheets. */
export interface SiteFiles {
  distDir: string;
  files: SiteFile[];
  pages: PageDoc[];
  /** Each `.css` file's text by its `dist/` path. */
  css: ReadonlyMap<string, string>;
  /** Each script's text by its `dist/` path; a listed script missing here fails the check. */
  js?: ReadonlyMap<string, string>;
  /** When `dist/index.html` was last written, in ms; null when it is missing. */
  indexMtimeMs: number | null;
}

/** The page id site-wide problems use. */
export const SITE = 'dist';
