import { existsSync, readFileSync, statSync } from 'node:fs';
import { isProblem, parsePage } from '../../scripts/verify/page.ts';
import type { PageDoc, VerifyContext } from '../../scripts/verify/types.ts';

/** The passing mini `dist/` under `tests/fixtures/built-site/site/`; failing variants are made from it in memory. */
export const FIXTURE_DIST = 'tests/fixtures/built-site/site';
export const FIXTURE_SHOWN = 'tests/fixtures/built-site/shown-numbers.json';
export const FIXTURE_COMMIT = '0123456789abcdef0123456789abcdef01234567';

export const context: VerifyContext = {
  identityLine: 'Builds things & ships them.',
  plainEmail: 'test.person@example.com',
  fileExists: (repoPath) => existsSync(repoPath) && statSync(repoPath).isFile(),
  dirExists: (repoPath) => existsSync(repoPath) && statSync(repoPath).isDirectory(),
};

export function fixtureHtml(file: string): string {
  return readFileSync(`${FIXTURE_DIST}/${file}`, 'utf8');
}

export function doc(file: string, html: string = fixtureHtml(file)): PageDoc {
  const parsed = parsePage(file, html);
  if (isProblem(parsed)) {
    throw new Error(parsed.message);
  }
  return parsed;
}

/** The passing page with `from` replaced by `to` (which must change it). */
export function variant(file: string, from: string | RegExp, to: string): PageDoc {
  const html = fixtureHtml(file);
  const changed = html.replace(from, to);
  if (changed === html) {
    throw new Error(`the variant of ${file} changed nothing`);
  }
  return doc(file, changed);
}

export function checks(problems: readonly { check: string }[]): string[] {
  return problems.map((problem) => problem.check);
}
