import { attr, elements } from './page.ts';
import type { PageDoc, Problem } from './types.ts';

/**
 * No page loads anything from another site, and links open in the same tab
 * over https (NFR6.7, NFR6.10). Attributes are read from the parsed tree.
 */

const RESOURCE_RELS = new Set(['stylesheet', 'preload', 'icon', 'manifest', 'modulepreload']);
const ABSOLUTE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

/** Every resource URL an element loads: src, each srcset entry, poster, object data, resource link href. */
export function resourceUrls(element: Parameters<typeof attr>[0]): string[] {
  const urls: string[] = [];
  const src = attr(element, 'src');
  if (src !== undefined) urls.push(src);
  const srcset = attr(element, 'srcset');
  if (srcset !== undefined) {
    urls.push(
      ...srcset
        .split(',')
        .map((entry) => entry.trim().split(/\s+/)[0] ?? '')
        .filter((url) => url !== ''),
    );
  }
  const poster = attr(element, 'poster');
  if (poster !== undefined) urls.push(poster);
  if (element.name === 'object') {
    const data = attr(element, 'data');
    if (data !== undefined) urls.push(data);
  }
  if (element.name === 'link') {
    const rels = (attr(element, 'rel') ?? '').toLowerCase().split(/\s+/);
    const href = attr(element, 'href');
    if (href !== undefined && rels.some((rel) => RESOURCE_RELS.has(rel))) urls.push(href);
  }
  return urls;
}

export function linkProblems(doc: PageDoc): Problem[] {
  const problems: Problem[] = [];
  const add = (check: string, message: string) => problems.push({ page: doc.page, check, message });
  for (const element of elements(doc.tree)) {
    for (const url of resourceUrls(element)) {
      const trimmed = url.trim();
      if (/^data:/i.test(trimmed)) {
        add('data-url', `${element.name} loads a data: URL`);
      } else if (ABSOLUTE.test(trimmed)) {
        add('offsite', `${element.name} loads ${trimmed} from another site`);
      }
    }
    if (element.attributes['target'] !== undefined) {
      add('target', `${element.name} has target="${attr(element, 'target') ?? ''}"`);
    }
    if (element.name === 'a' && /^http:/i.test((attr(element, 'href') ?? '').trim())) {
      add('http-link', `a link uses http: ${attr(element, 'href') ?? ''}`);
    }
  }
  return problems;
}
