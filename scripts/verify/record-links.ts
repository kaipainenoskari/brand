import { REPO_URL } from '../../src/lib/receipts/link.ts';
import { attr, byName } from './page.ts';
import { isTracked } from './raw.ts';
import type { PageDoc, Problem, VerifyContext } from './types.ts';

/**
 * Every link into the repository, on every page (BR2.5; NFR8.6): a
 * `/blob/` or `/tree/` link must point at an existing path with no `..`,
 * tracked by git in CI (a warning locally, a notice without `.git`); a
 * `/commit/` link must name the export's commit.
 */

const REPO_PATTERN = REPO_URL.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const INTO_REPO = new RegExp(`^${REPO_PATTERN}/`);
const RECORD = new RegExp(`^${REPO_PATTERN}/(blob|tree)/([0-9a-f]{40})/(.+)$`);
const COMMIT = new RegExp(`^${REPO_PATTERN}/commit/([^/?#]+)$`);

export interface RecordLinkResult {
  problems: Problem[];
  /** Repo paths linked but not tracked by git (warned locally, failed in CI). */
  untracked: string[];
}

export function recordLinkProblems(doc: PageDoc, context: VerifyContext): RecordLinkResult {
  const problems: Problem[] = [];
  const untracked: string[] = [];
  const add = (check: string, message: string) => problems.push({ page: doc.page, check, message });

  for (const anchor of byName(doc.tree, 'a')) {
    const href = (attr(anchor, 'href') ?? '').trim();
    if (!INTO_REPO.test(href)) {
      continue;
    }
    const commit = COMMIT.exec(href);
    if (commit !== null) {
      if (context.exportCommit !== undefined && commit[1] !== context.exportCommit) {
        add('commit-link', `${href} does not name the export's commit ${context.exportCommit}`);
      }
      continue;
    }
    const match = RECORD.exec(href);
    if (match === null) {
      add(
        'record-link',
        `${href} does not start with ${REPO_URL}/blob/<commit>/ or ${REPO_URL}/tree/<commit>/`,
      );
      continue;
    }
    const folder = match[1] === 'tree';
    const repoPath = decodeURIComponent(match[3] ?? '');
    const exists = folder ? (context.dirExists ?? (() => false)) : context.fileExists;
    if (repoPath.split('/').includes('..') || !exists(repoPath)) {
      add('record-link', `${href} points at ${repoPath}, which does not exist in the repo`);
      continue;
    }
    if (Array.isArray(context.tracked) && !isTracked(context.tracked, repoPath, folder)) {
      untracked.push(repoPath);
    }
  }
  return { problems, untracked };
}

/**
 * Runs the record-link check over every page and applies the tracked rule
 * once: untracked paths fail in CI and warn locally; no `.git` gives one notice.
 */
export function recordLinksAcross(pages: readonly PageDoc[], context: VerifyContext): Problem[] {
  const problems: Problem[] = [];
  const untracked = new Map<string, Set<string>>();
  for (const doc of pages) {
    const result = recordLinkProblems(doc, context);
    problems.push(...result.problems);
    if (result.untracked.length > 0) {
      untracked.set(doc.page, new Set(result.untracked));
    }
  }
  if (context.tracked === null) {
    context.notify?.(
      'verify:built: notice: git ls-files failed; checked only that each record link exists in the working tree',
    );
  }
  for (const [page, paths] of untracked) {
    const line = `record links point at paths git does not track: ${[...paths].join(', ')}`;
    if (context.ci === true) {
      problems.push({ page, check: 'record-link', message: line });
    } else {
      context.notify?.(
        `verify:built: warning: ${page}: ${line} (they must be committed before the site goes live)`,
      );
    }
  }
  return problems;
}
