import type { ElementNode } from 'ultrahtml';
import { unpackSteps, type ThreadData, type ThreadStep } from '../../src/lib/diagrams/thread.ts';
import { ancestors, attr, byName, elements, textOf } from './page.ts';
import type { PageDoc, Problem, SiteFiles } from './types.ts';
import { SITE } from './types.ts';

/**
 * U6's built-page checks (u6 W7; BR5.1 to BR5.3; NFR1.11, NFR2.6, NFR2.8,
 * NFR6.18, NFR6.19, NFR10.34, NFR12.2), and the thread's own (home loop story
 * design). Pure over the loaded `dist/`: every problem is listed, none
 * throws. "U6 SVG" means any `svg` inside a `.dg` element.
 */

/** The seven slot names, written here so `scripts/verify` imports no component code; a test pins them to `SLOT_NAMES`. */
export const SLOT_NAMES_LOCAL = [
  'home-hero',
  'method-overview',
  'work-agent-graph',
  'work-loop',
  'guide-card-thumbnail',
  'guide-general',
  'guide-in-this-build-chart',
] as const;

/** The element budget per page (NFR1.11). */
export const ELEMENT_LIMITS: Readonly<Record<string, number>> = {
  '/': 1400,
  '/work': 200,
  '/record': 2000,
};
/** The pages that may load a script, one each (reading pages design). */
export const mayHoldScript = (page: string): boolean =>
  THREAD_PAGES.has(page) || page === '/about' || page === '/guides' || page.startsWith('/guides/');
/** The pages that carry the build's thread. */
export const THREAD_PAGES: ReadonlySet<string> = new Set(['/', '/work']);
const BANNED_SVG = new Set([
  'image',
  'foreignobject',
  'script',
  'a',
  'lineargradient',
  'radialgradient',
  'filter',
  'style',
]);
const FOCUSABLE = new Set(['a', 'input', 'button', 'select', 'textarea']);

function classes(element: ElementNode): string[] {
  return (attr(element, 'class') ?? '').split(/\s+/).filter((name) => name !== '');
}

function hasClass(element: ElementNode, name: string): boolean {
  return classes(element).includes(name);
}

/** The outermost `.dg` elements of a page. */
function roots(doc: PageDoc): ElementNode[] {
  return elements(doc.tree).filter(
    (element) => hasClass(element, 'dg') && !ancestors(element).some((up) => hasClass(up, 'dg')),
  );
}

function u6Svgs(doc: PageDoc): ElementNode[] {
  return roots(doc).flatMap((root) => byName(root, 'svg'));
}

function svgRefProblems(doc: PageDoc, add: (check: string, message: string) => void): void {
  for (const svg of u6Svgs(doc)) {
    for (const element of elements(svg)) {
      const name = element.name.toLowerCase();
      if (BANNED_SVG.has(name)) add('svg-ref', `an svg holds <${element.name}>`);
      for (const [key, raw] of Object.entries(element.attributes)) {
        const lower = key.toLowerCase();
        if (
          (lower === 'href' || lower === 'xlink:href') &&
          !(attr(element, key) ?? raw).startsWith('#')
        ) {
          add(
            'svg-ref',
            `an svg <${element.name}> links outside the figure: ${attr(element, key) ?? raw}`,
          );
        }
        if (lower.startsWith('on')) add('svg-ref', `an svg <${element.name}> has ${key}`);
        if (lower === 'style') add('svg-ref', `an svg <${element.name}> has a style attribute`);
      }
    }
  }
}

function shapeProblems(doc: PageDoc, add: (check: string, message: string) => void): void {
  for (const svg of u6Svgs(doc)) {
    const missing = ['viewBox', 'width', 'height'].filter((name) => attr(svg, name) === undefined);
    if (attr(svg, 'aria-hidden') !== 'true') missing.unshift('aria-hidden="true"');
    if (missing.length > 0) add('diagram-shape', `an svg has no ${missing.join(', ')}`);
  }
  for (const figure of byName(doc.tree, 'figure').filter((element) => hasClass(element, 'dg'))) {
    const count = byName(figure, 'figcaption').length;
    if (count !== 1) add('diagram-shape', `a figure.dg has ${count} figcaptions`);
  }
  for (const root of roots(doc)) {
    for (const element of elements(root)) {
      const focusable =
        FOCUSABLE.has(element.name.toLowerCase()) || attr(element, 'tabindex') !== undefined;
      const hidden = [element, ...ancestors(element)].some(
        (up) => attr(up, 'aria-hidden') === 'true',
      );
      if (focusable && hidden) {
        add('diagram-shape', `a focusable <${element.name}> is inside an aria-hidden subtree`);
      }
    }
  }
  const seen = new Set<string>();
  for (const element of elements(doc.tree)) {
    const id = attr(element, 'id');
    if (id === undefined) continue;
    if (seen.has(id)) add('diagram-shape', `the id ${id} is used twice`);
    seen.add(id);
  }
}

function startsWithValue(text: string, value: string): boolean {
  return new RegExp(`^${value}(?!\\d)`).test(text);
}

function pairProblems(doc: PageDoc, add: (check: string, message: string) => void): void {
  const shownEls = elements(doc.tree).filter(
    (element) => attr(element, 'data-shown') !== undefined,
  );
  const wide = u6Svgs(doc).filter((svg) => hasClass(svg, 'w'));
  for (const part of wide.flatMap((svg) => elements(svg))) {
    const key = attr(part, 'data-key');
    const value = attr(part, 'data-value');
    if (key === undefined || value === undefined) continue;
    const listed = shownEls.some(
      (element) => attr(element, 'data-shown') === key && startsWithValue(textOf(element), value),
    );
    if (!listed) add('diagram-pairs', `the drawn ${key} = ${value} has no listed number to match`);
  }
}

type DrawnStep = Pick<ThreadStep, 'approved'> & { checks: readonly unknown[] };

const isThread = (element: ElementNode): boolean =>
  attr(element, 'data-thread') !== undefined || attr(element, 'data-scene') !== undefined;

/** The data of Home's thread or Work's scene, or undefined when it cannot be read. */
export function threadOf(section: ElementNode): DrawnStep[] | undefined {
  try {
    const scene = attr(section, 'data-scene');
    if (scene !== undefined) {
      const { steps } = JSON.parse(scene) as { steps: DrawnStep[] };
      return steps.length > 0 && steps.every((step) => step.checks.length > 0) ? steps : undefined;
    }
    const { steps } = JSON.parse(attr(section, 'data-thread') ?? '') as { steps: ThreadData };
    const read = unpackSteps(steps);
    return read.length > 0 && read.every((step) => step.checks.length > 0) ? read : undefined;
  } catch {
    return undefined;
  }
}

type SceneData = {
  base: string;
  steps: {
    part: string;
    name: string;
    checks: { passed: boolean; findings: number; review: string }[];
  }[];
};

const childItems = (list: ElementNode | undefined): ElementNode[] =>
  (list?.children ?? []).filter(
    (child): child is ElementNode => (child as ElementNode).name === 'li',
  );

/**
 * The scene and the plain list on Work say the same: every loop by name, and
 * every check with its review, its findings and whether it passed.
 */
function sceneListProblems(
  section: ElementNode,
  add: (check: string, message: string) => void,
): void {
  const { base, steps } = JSON.parse(attr(section, 'data-scene') ?? '') as SceneData;
  const box = elements(section).find((element) => hasClass(element, 'every-loop'));
  const items = childItems(box === undefined ? undefined : byName(box, 'ul')[0]);
  if (items.length !== steps.length) {
    add('scene-list', `the scene has ${steps.length} loops; the list has ${items.length}`);
    return;
  }
  const names = steps.map((step) => `${step.part}: ${step.name}`);
  if (new Set(names).size < names.length) add('scene-list', 'two loops have the same name');
  steps.forEach((step, index) => {
    const item = items[index]!;
    const name = byName(item, 'strong')[0];
    const drawn = [
      names[index],
      ...step.checks.map((check) => `${base}${check.review} ${check.findings} ${check.passed}`),
    ];
    const listed = [
      name === undefined ? '' : textOf(name).trim(),
      ...childItems(byName(item, 'ul')[0]).map((check) => {
        const text = textOf(check);
        const link = byName(check, 'a')[0];
        const href = link === undefined ? '' : attr(link, 'href');
        return `${href} ${/(\d+) findings/.exec(text)?.[1]} ${!text.includes('not ready')}`;
      }),
    ];
    if (drawn.join('\n') !== listed.join('\n')) {
      add('scene-list', `the scene and the list differ on loop ${index + 1}, ${names[index]}`);
    }
  });
}

/**
 * The thread draws what the page says: its loops, checks and gold marks equal
 * the page's linked totals, and its text is there without the script.
 */
function threadProblems(doc: PageDoc, add: (check: string, message: string) => void): void {
  const sections = elements(doc.tree).filter(isThread);
  if (sections.length === 0) return;
  if (!THREAD_PAGES.has(doc.page)) add('thread', `a thread is on ${doc.page}`);
  if (sections.length > 1) add('thread', `the page has ${sections.length} threads`);
  const listed = (key: string): number | undefined => {
    const element = elements(doc.tree).find((one) => attr(one, 'data-shown') === key);
    const value = element === undefined ? undefined : /^\d+/.exec(textOf(element))?.[0];
    return value === undefined ? undefined : Number(value);
  };
  for (const section of sections) {
    const steps = threadOf(section);
    if (steps === undefined) {
      add('thread', 'the thread data cannot be read');
      continue;
    }
    const drawn: [string, string, number][] = [
      ['loops', 'loopTotals.loops', steps.length],
      ['checks', 'loopTotals.checks', steps.flatMap((step) => step.checks).length],
      ['approvals', 'loopTotals.resultsApproved', steps.filter((step) => step.approved).length],
    ];
    for (const [name, key, count] of drawn) {
      const value = listed(key);
      if (value !== count) {
        add('thread', `the thread draws ${count} ${name}; the page lists ${value ?? 'none'}`);
      }
    }
    if (!elements(section).some((element) => hasClass(element, 'still'))) {
      add('thread', 'the thread has no still picture for readers without the script');
    }
    if (attr(section, 'data-scene') !== undefined) sceneListProblems(section, add);
  }
}

function elementProblems(doc: PageDoc, add: (check: string, message: string) => void): void {
  const limit = ELEMENT_LIMITS[doc.page];
  if (limit === undefined) return;
  const count = roots(doc).reduce((sum, root) => sum + elements(root).length, 0);
  if (count > limit) add('diagram-elements', `${count} diagram elements, over ${limit}`);
}

/** The per-page checks. */
function pageProblems(doc: PageDoc): Problem[] {
  const problems: Problem[] = [];
  const add = (check: string, message: string) => problems.push({ page: doc.page, check, message });
  svgRefProblems(doc, add);
  shapeProblems(doc, add);
  pairProblems(doc, add);
  threadProblems(doc, add);
  elementProblems(doc, add);
  return problems;
}

export function diagramProblems(site: Pick<SiteFiles, 'pages'>): Problem[] {
  const problems = site.pages.flatMap(pageProblems);
  const filled = new Set(
    site.pages.flatMap((doc) =>
      elements(doc.tree).flatMap((element) => {
        const slot = attr(element, 'data-slot');
        return slot === undefined ? [] : [slot];
      }),
    ),
  );
  for (const name of SLOT_NAMES_LOCAL) {
    if (!filled.has(name)) {
      problems.push({
        page: SITE,
        check: 'slots-filled',
        message: `no page fills the slot ${name}`,
      });
    }
  }
  return problems;
}
