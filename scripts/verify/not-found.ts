import { attr, byName } from './page.ts';
import type { PageDoc, Problem } from './types.ts';

/** BR1.8: `dist/404.html` exists and its main content links to Home and to the Guides page. */
export function notFoundProblems(pages: readonly PageDoc[]): Problem[] {
  const page = pages.find((doc) => doc.file === '404.html');
  if (page === undefined) {
    return [{ page: '/404', check: '404', message: 'dist/404.html is missing' }];
  }
  // The page's own two links, not the header's.
  const main = byName(page.tree, 'main')[0] ?? page.tree;
  const hrefs = new Set(byName(main, 'a').map((anchor) => attr(anchor, 'href') ?? ''));
  const problems: Problem[] = [];
  if (!hrefs.has('/')) {
    problems.push({ page: page.page, check: '404', message: 'the page has no link to Home (/)' });
  }
  if (!hrefs.has('/guides/') && !hrefs.has('/guides')) {
    problems.push({
      page: page.page,
      check: '404',
      message: 'the page has no link to the guides (/guides/)',
    });
  }
  return problems;
}
