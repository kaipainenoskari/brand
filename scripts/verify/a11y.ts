import { ELEMENT_NODE, TEXT_NODE, type ElementNode } from 'ultrahtml';
import { ancestors, attr, byName, elements, nextElementSibling, textOf } from './page.ts';
import type { PageDoc, Problem, VerifyContext } from './types.ts';

/**
 * The automatic accessibility items (BR6.1; NFR2.3, NFR4.1; the checklist's
 * A1 to A3, A7, A11, A13, A17, A18, A20 static part, A21 to A23), plus
 * `viewport` and `home-h1`. Pure; each returns the page's problems.
 */

const HEADING = /^h([1-6])$/;
const DATE_IN_TEXT = /\b\d{4}-\d{2}-\d{2}\b/;
const NOT_DATE_TEXT = new Set(['time', 'pre', 'code', 'script', 'style', 'title']);

function hasClass(element: ElementNode, name: string): boolean {
  return (attr(element, 'class') ?? '').split(/\s+/).includes(name);
}

/**
 * The thread's still picture has its text in the same section: Home's story
 * as headed chapters, Work's as the list of every loop.
 */
function hasThreadText(figure: ElementNode): boolean {
  const section = ancestors(figure).find(
    (up) => attr(up, 'data-thread') !== undefined || attr(up, 'data-scene') !== undefined,
  );
  return (
    section !== undefined &&
    elements(section).some(
      (element) =>
        attr(element, 'data-chapter') === 'whole' ||
        (hasClass(element, 'every-loop') && byName(element, 'li').length > 0),
    )
  );
}

/** A table, a list, or U5's `div.table-wrap` whose first element child is a table. */
function isTextVersion(element: ElementNode): boolean {
  if (['table', 'ul', 'ol'].includes(element.name)) return true;
  // A folded table is one press away for everyone.
  if (element.name === 'details') return byName(element, 'table').length > 0;
  if (element.name !== 'div' || !hasClass(element, 'table-wrap')) return false;
  const first = element.children.find((child) => child.type === ELEMENT_NODE);
  return (first as ElementNode | undefined)?.name === 'table';
}

function count(doc: PageDoc, predicate: (element: ElementNode) => boolean): ElementNode[] {
  return elements(doc.tree).filter(predicate);
}

export function a11yProblems(
  doc: PageDoc,
  context: Pick<VerifyContext, 'identityLine'>,
): Problem[] {
  const problems: Problem[] = [];
  const add = (check: string, message: string) => problems.push({ page: doc.page, check, message });
  const all = elements(doc.tree);

  // A1: exactly one h1.
  const h1s = byName(doc.tree, 'h1');
  if (h1s.length !== 1) {
    add('A1', `the page has ${h1s.length} h1 elements; expected exactly 1`);
  }

  // A2: no skipped heading level.
  let previous = 0;
  for (const element of all) {
    const match = HEADING.exec(element.name.toLowerCase());
    if (match === null) {
      continue;
    }
    const level = Number(match[1]);
    if (level > previous + 1) {
      add('A2', `h${level} "${textOf(element)}" follows h${previous === 0 ? 'nothing' : previous}`);
    }
    previous = level;
  }

  // A3: landmarks once each.
  const landmarks: [string, (element: ElementNode) => boolean][] = [
    ['header', (element) => element.name === 'header'],
    [
      'nav aria-label="Main"',
      (element) => element.name === 'nav' && attr(element, 'aria-label') === 'Main',
    ],
    ['main#main', (element) => element.name === 'main' && attr(element, 'id') === 'main'],
    ['footer', (element) => element.name === 'footer'],
  ];
  for (const [name, predicate] of landmarks) {
    const found = count(doc, predicate).length;
    if (found !== 1) {
      add('A3', `the page has ${found} ${name}; expected exactly 1`);
    }
  }

  // A7: at most one aria-current="page", inside the header.
  const current = all.filter((element) => attr(element, 'aria-current') === 'page');
  if (current.length > 1) {
    add('A7', `the page has ${current.length} aria-current="page" links; expected at most 1`);
  }
  for (const element of current) {
    if (!ancestors(element).some((ancestor) => ancestor.name === 'header')) {
      add('A7', 'aria-current="page" is outside the header');
    }
  }

  // A11: every img has a non-empty alt.
  for (const image of byName(doc.tree, 'img')) {
    if ((attr(image, 'alt') ?? '').trim() === '') {
      add('A11', `img ${attr(image, 'src') ?? ''} has no alt text`);
    }
  }

  // A13: every shown count names its value and "source record".
  for (const element of all.filter((candidate) => attr(candidate, 'data-shown') !== undefined)) {
    const label = attr(element, 'aria-label') ?? '';
    const value = /\d+/.exec(textOf(element))?.[0];
    if (
      !label.endsWith(', source record') ||
      value === undefined ||
      !label.startsWith(`${value} `)
    ) {
      add(
        'A13',
        `shown count ${attr(element, 'data-shown') ?? ''} has the accessible name "${label}"`,
      );
    }
  }

  // A17: html lang="en".
  const html = byName(doc.tree, 'html')[0];
  if (html === undefined || attr(html, 'lang') !== 'en') {
    add('A17', 'the html element has no lang="en"');
  }

  // A18: every date is a time element with datetime.
  for (const time of byName(doc.tree, 'time')) {
    if (!/^\d{4}-\d{2}(-\d{2})?/.test(attr(time, 'datetime') ?? '')) {
      add('A18', `time "${textOf(time)}" has no datetime`);
    }
  }
  for (const element of all) {
    if (
      NOT_DATE_TEXT.has(element.name) ||
      ancestors(element).some((a) => NOT_DATE_TEXT.has(a.name))
    ) {
      continue;
    }
    const ownText = element.children
      .filter((child) => child.type === TEXT_NODE)
      .map((child) => String((child as { value?: unknown }).value ?? ''))
      .join(' ');
    // A date inside a quoted finding is the reviewer's text, not a date of the page.
    const quoted = [element, ...ancestors(element)].some((up) => hasClass(up, 'finding-list'));
    const date = quoted ? undefined : DATE_IN_TEXT.exec(ownText)?.[0];
    if (date !== undefined) {
      add('A18', `the date ${date} is not in a time element`);
    }
  }

  // A20 (static part): every pre is, or is inside, a labelled keyboard region.
  for (const pre of byName(doc.tree, 'pre')) {
    const region = [pre, ...ancestors(pre)].find(
      (element) =>
        attr(element, 'role') === 'region' &&
        attr(element, 'tabindex') === '0' &&
        (attr(element, 'aria-label') ?? '').startsWith('Code example'),
    );
    if (region === undefined) {
      add('A20', 'a code block is not a labelled region with tabindex="0"');
    }
  }

  // A21: /record has a visible #findings.
  if (doc.page === '/record') {
    const findings = all.find((element) => attr(element, 'id') === 'findings');
    if (findings === undefined) {
      add('A21', '/record has no #findings');
    } else if (ancestors(findings).some((ancestor) => ancestor.name === 'details')) {
      add('A21', '#findings is inside a closed details element');
    }
  }

  // A22: every figure is followed by its text version. U5's `div.table-wrap`
  // around a table counts as the table.
  for (const figure of byName(doc.tree, 'figure')) {
    const next = nextElementSibling(figure);
    if (!hasThreadText(figure) && (next === undefined || !isTextVersion(next))) {
      add('A22', 'a figure is not followed by a table or a list');
    }
  }

  // A23: every svg is hidden from assistive technology and holds no link.
  for (const svg of byName(doc.tree, 'svg')) {
    if (attr(svg, 'aria-hidden') !== 'true') {
      add('A23', 'an svg has no aria-hidden="true"');
    }
    if (byName(svg, 'a').length > 0) {
      add('A23', 'an svg holds a link');
    }
  }

  // viewport (NFR4.1).
  const viewport = byName(doc.tree, 'meta').find((meta) => attr(meta, 'name') === 'viewport');
  if (viewport === undefined || !(attr(viewport, 'content') ?? '').includes('width=device-width')) {
    add('viewport', 'the page has no viewport meta tag with width=device-width');
  }

  // home-h1 (U1 rule, kept).
  if (doc.page === '/' && h1s.length === 1) {
    const text = textOf(h1s[0]!);
    if (text !== context.identityLine) {
      add(
        'home-h1',
        `the h1 is ${JSON.stringify(text)}; expected the identity line ${JSON.stringify(context.identityLine)}`,
      );
    }
  }

  return problems;
}
