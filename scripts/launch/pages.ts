import { statSync } from 'node:fs';
import { join } from 'node:path';
import type {
  LinkFacts,
  LinkTarget,
  Loaded,
  PageFacts,
  PagesFacts,
  RowFacts,
} from '../../src/lib/launch/types.ts';
import { pageId } from '../../src/lib/site/page-id.ts';
import { attr, byName, distPath, elements, loadSite, textOf } from '../verify/page.ts';
import { recordLinkProblems } from '../verify/record-links.ts';
import type { PageDoc } from '../verify/types.ts';

/**
 * Built pages to plain facts (u9 BR3.1, BR7.3, NFR13.10). U5's page reader
 * does the parsing and decodes entities, here and nowhere else, and U5's
 * record-link rule runs on the guide pages, because it needs the files.
 */

const ROW = /^(experience|education)-(.+)$/;
const GUIDE_PAGE = /^\/guides\/[^/]+$/;

/** Where a link leads on the site; null off the site, and for an address with a broken `%` code. */
function linkTarget(doc: PageDoc, href: string): LinkTarget | null {
  const mark = href.indexOf('#');
  const path = mark === -1 ? href : href.slice(0, mark);
  try {
    const anchor = mark === -1 ? '' : decodeURIComponent(href.slice(mark + 1));
    const target = path === '' ? doc.file : distPath(doc.file, path);
    return target === undefined
      ? null
      : { page: pageId(target), anchor: anchor === '' ? null : anchor };
  } catch {
    return null;
  }
}

type PageElement = ReturnType<typeof elements>[number];

function rowFacts(element: PageElement): RowFacts[] {
  const match = ROW.exec(attr(element, 'data-testid') ?? '');
  if (match === null) {
    return [];
  }
  const texts = (marker: string) =>
    elements(element)
      .filter((part) => attr(part, 'data-testid') === marker)
      .map(textOf);
  return [
    {
      kind: match[1] === 'education' ? 'education' : 'experience',
      id: match[2] ?? '',
      title: texts('row-title'),
      subtitle: texts('row-subtitle'),
      dates: texts('row-dates'),
      summary: texts('row-summary'),
    },
  ];
}

/** One parsed page as facts. Its record links are checked by `loadPages`. */
export function pageFacts(doc: PageDoc): PageFacts {
  const all = elements(doc.tree);
  const links: LinkFacts[] = [];
  let section: LinkFacts['section'] = null;
  for (const element of all) {
    const name = element.name.toLowerCase();
    if (name === 'h2') {
      section = { id: attr(element, 'id') ?? null, text: textOf(element) };
    } else if (name === 'a') {
      const href = (attr(element, 'href') ?? '').trim();
      links.push({
        marker: attr(element, 'data-testid') ?? null,
        text: textOf(element),
        href,
        target: linkTarget(doc, href),
        section,
      });
    }
  }
  const heading = byName(doc.tree, 'h1')[0];
  return {
    id: doc.page,
    file: doc.file,
    h1: heading === undefined ? null : textOf(heading),
    h2s: byName(doc.tree, 'h2').map(textOf),
    ids: new Set(all.flatMap((element) => attr(element, 'id') ?? [])),
    links,
    rows: all.flatMap(rowFacts),
    recordProblems: { ok: true, value: [] },
  };
}

function isThere(path: string, kind: 'file' | 'folder'): boolean {
  try {
    const stats = statSync(path);
    return kind === 'file' ? stats.isFile() : stats.isDirectory();
  } catch {
    return false;
  }
}

/** U5's record-link rule on one page; an error stays with that page. */
function recordProblems(
  root: string,
  doc: PageDoc,
  exportCommit: Loaded<string>,
): Loaded<readonly string[]> {
  if (!exportCommit.ok) {
    return exportCommit;
  }
  try {
    const { problems } = recordLinkProblems(doc, {
      // The rule reads neither of these two.
      identityLine: '',
      plainEmail: '',
      exportCommit: exportCommit.value,
      fileExists: (path) => isThere(join(root, path), 'file'),
      dirExists: (path) => isThere(join(root, path), 'folder'),
    });
    return { ok: true, value: problems.map((problem) => problem.message) };
  } catch (error) {
    return { ok: false, error };
  }
}

/** Every page of `<root>/dist/`. Throws when the folder can't be read. */
export async function loadPages(root: string, exportCommit: Loaded<string>): Promise<PagesFacts> {
  const { site, problems } = await loadSite(join(root, 'dist'));
  const pages = new Map<string, PageFacts>();
  for (const doc of site.pages) {
    const facts = pageFacts(doc);
    pages.set(
      doc.page,
      GUIDE_PAGE.test(doc.page)
        ? { ...facts, recordProblems: recordProblems(root, doc, exportCommit) }
        : facts,
    );
  }
  return { pages, unreadable: new Set(problems.map((problem) => problem.page)) };
}
