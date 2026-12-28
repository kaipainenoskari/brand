import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import {
  COMMENT_NODE,
  DOCUMENT_NODE,
  ELEMENT_NODE,
  parse,
  TEXT_NODE,
  type DocumentNode,
  type ElementNode,
} from 'ultrahtml';
import { pageId } from '../../src/lib/site/page-id.ts';
import type { PageDoc, Problem, SiteFile, SiteFiles } from './types.ts';

/**
 * Loads `dist/` once (TS-15): every file with its size, every page parsed
 * with `ultrahtml`, every stylesheet's text. A page that does not parse is a
 * `parse` problem for that page, and the other pages are still checked.
 */

type AnyNode =
  | DocumentNode
  | ElementNode
  | { type: number; value?: string; parent?: unknown; children?: AnyNode[] };

/** Decodes the entities a built page can hold, numeric and the usual named ones. */
export function decodeEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, digits: string) => safeCodePoint(Number.parseInt(digits, 16)))
    .replace(/&#([0-9]+);/g, (_, digits: string) => safeCodePoint(Number.parseInt(digits, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, '\u00a0')
    .replace(/&amp;/g, '&');
}

function safeCodePoint(code: number): string {
  return Number.isInteger(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
}

/** Every element under `node`, in document order. */
export function elements(node: AnyNode): ElementNode[] {
  const found: ElementNode[] = [];
  const visit = (current: AnyNode): void => {
    if (current.type === ELEMENT_NODE) {
      found.push(current as ElementNode);
    }
    for (const child of (current as { children?: AnyNode[] }).children ?? []) {
      visit(child);
    }
  };
  visit(node);
  return found;
}

/** Every element with this tag name under `node`. */
export function byName(node: AnyNode, name: string): ElementNode[] {
  return elements(node).filter((element) => element.name.toLowerCase() === name);
}

/** An attribute's decoded value, or undefined when it is absent. */
export function attr(element: ElementNode, name: string): string | undefined {
  const value = element.attributes[name];
  return value === undefined ? undefined : decodeEntities(value);
}

/** The text under a node, entities decoded and whitespace runs collapsed. */
export function textOf(node: AnyNode): string {
  const parts: string[] = [];
  const visit = (current: AnyNode): void => {
    if (current.type === TEXT_NODE) {
      parts.push((current as { value: string }).value);
    } else if (current.type !== COMMENT_NODE) {
      for (const child of (current as { children?: AnyNode[] }).children ?? []) {
        visit(child);
      }
    }
  };
  visit(node);
  return decodeEntities(parts.join('')).replace(/\s+/g, ' ').trim();
}

/** The element's ancestors, nearest first. */
export function ancestors(element: ElementNode): ElementNode[] {
  const found: ElementNode[] = [];
  let current = element.parent as AnyNode | undefined;
  while (current !== undefined && current.type !== DOCUMENT_NODE) {
    if (current.type === ELEMENT_NODE) {
      found.push(current as ElementNode);
    }
    current = (current as { parent?: AnyNode }).parent;
  }
  return found;
}

/** The next element after this one under the same parent, skipping text and comments. */
export function nextElementSibling(element: ElementNode): ElementNode | undefined {
  const siblings = ((element.parent as { children?: AnyNode[] } | undefined)?.children ??
    []) as AnyNode[];
  const index = siblings.indexOf(element);
  for (const sibling of siblings.slice(index + 1)) {
    if (sibling.type === ELEMENT_NODE) {
      return sibling as ElementNode;
    }
    if (sibling.type === TEXT_NODE && (sibling as { value: string }).value.trim() !== '') {
      return undefined;
    }
  }
  return undefined;
}

/** Parses one page; a parse failure is a problem, never a throw. */
export function parsePage(file: string, html: string): PageDoc | Problem {
  const page = pageId(file);
  try {
    const tree = parse(html) as DocumentNode;
    if (tree === null || typeof tree !== 'object' || tree.type !== DOCUMENT_NODE) {
      return { page, check: 'parse', message: `${file} did not parse into a document` };
    }
    return { page, file, html, tree };
  } catch (error) {
    return {
      page,
      check: 'parse',
      message: `${file} does not parse: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

export function isProblem(value: PageDoc | Problem): value is Problem {
  return 'check' in value;
}

/** Every file under `root`, with its size, as forward-slash paths relative to `root`. */
export async function listSiteFiles(root: string): Promise<SiteFile[]> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  const files: SiteFile[] = [];
  for (const entry of entries) {
    if (entry.isFile()) {
      const full = join(entry.parentPath, entry.name);
      files.push({ path: relative(root, full).replace(/\\/g, '/'), size: (await stat(full)).size });
    }
  }
  return files.sort((a, b) => a.path.localeCompare(b.path));
}

/** Reads `dist/`: the listing, every page parsed, every stylesheet. */
export async function loadSite(
  distDir: string,
  parseOne: typeof parsePage = parsePage,
): Promise<{ site: SiteFiles; problems: Problem[] }> {
  const files = await listSiteFiles(distDir);
  const pages: PageDoc[] = [];
  const problems: Problem[] = [];
  const css = new Map<string, string>();
  const js = new Map<string, string>();
  for (const file of files) {
    if (/\.html$/i.test(file.path)) {
      const parsed = parseOne(file.path, await readFile(join(distDir, file.path), 'utf8'));
      if (isProblem(parsed)) {
        problems.push(parsed);
      } else {
        pages.push(parsed);
      }
    } else if (/\.css$/i.test(file.path)) {
      css.set(file.path, await readFile(join(distDir, file.path), 'utf8'));
    } else if (/\.m?js$/i.test(file.path)) {
      js.set(file.path, await readFile(join(distDir, file.path), 'utf8'));
    }
  }
  const indexMtimeMs = await stat(join(distDir, 'index.html')).then(
    (stats) => stats.mtimeMs,
    () => null,
  );
  return { site: { distDir, files, pages, css, js, indexMtimeMs }, problems };
}

/**
 * Resolves a URL path used on `page` (in `dist/` at `file`) to a `dist/` path:
 * `/a/b.css` and `../b.css` both work. Returns undefined for anything off the site.
 */
export function distPath(file: string, href: string): string | undefined {
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//')) {
    return undefined;
  }
  const clean = href.split(/[?#]/)[0] ?? '';
  const base = clean.startsWith('/') ? [] : file.split('/').slice(0, -1);
  const segments = [...base];
  for (const part of clean.split('/')) {
    if (part === '' || part === '.') {
      continue;
    }
    if (part === '..') {
      segments.pop();
    } else {
      segments.push(decodeURIComponent(part));
    }
  }
  return segments.join('/');
}
