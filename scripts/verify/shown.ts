import { readFile } from 'node:fs/promises';
import { attr, elements, textOf } from './page.ts';
import type { PageDoc, Problem, SiteFiles, VerifyContext } from './types.ts';
import { SITE } from './types.ts';

/**
 * The built pages and `.astro/shown-numbers.json` agree both ways (BR2.5;
 * NFR13.3): every `data-shown` element is in the list with the same page,
 * key, value and href, and every listed number is on its page. Skipped when
 * no list path is given (U1's fixtures).
 */

export const STALE_SLACK_MS = 1000;

export interface ListedNumber {
  page: string;
  key: string;
  value: number;
  href: string;
}

interface ShownFile {
  builtAt: string;
  numbers: ListedNumber[];
}

function isShownFile(value: unknown): value is ShownFile {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<ShownFile>;
  return (
    typeof candidate.builtAt === 'string' &&
    Array.isArray(candidate.numbers) &&
    candidate.numbers.every(
      (number) =>
        typeof number === 'object' &&
        number !== null &&
        typeof number.page === 'string' &&
        typeof number.key === 'string' &&
        typeof number.value === 'number' &&
        typeof number.href === 'string',
    )
  );
}

const id = (number: ListedNumber) =>
  `${number.page}\u0000${number.key}\u0000${number.value}\u0000${number.href}`;

/** The numbers drawn on a page, read from its `data-shown` elements. */
export function drawnNumbers(doc: PageDoc): ListedNumber[] {
  return elements(doc.tree)
    .filter((element) => attr(element, 'data-shown') !== undefined)
    .map((element) => ({
      page: doc.page,
      key: attr(element, 'data-shown') ?? '',
      value: Number(/\d+/.exec(textOf(element))?.[0] ?? Number.NaN),
      href: attr(element, 'href') ?? '',
    }));
}

/** Compares the drawn and listed numbers; pure. */
export function compareShown(
  pages: readonly PageDoc[],
  listed: readonly ListedNumber[],
): Problem[] {
  const problems: Problem[] = [];
  const listedIds = new Set(listed.map(id));
  const drawnIds = new Set<string>();
  for (const doc of pages) {
    for (const number of drawnNumbers(doc)) {
      drawnIds.add(id(number));
      if (!listedIds.has(id(number))) {
        problems.push({
          page: doc.page,
          check: 'shown-list',
          message: `${number.key} shows ${number.value} linking ${number.href}, which the shown-numbers list does not hold`,
        });
      }
    }
  }
  for (const number of listed) {
    if (!drawnIds.has(id(number))) {
      problems.push({
        page: number.page,
        check: 'shown-list',
        message: `the list holds ${number.key} = ${number.value}, which the page does not show`,
      });
    }
  }
  return problems;
}

/** Reads the list and compares it with the pages; a missing, unreadable or stale list fails. */
export async function shownProblems(
  site: Pick<SiteFiles, 'pages' | 'indexMtimeMs'>,
  context: Pick<VerifyContext, 'shownNumbersPath'>,
): Promise<Problem[]> {
  const path = context.shownNumbersPath;
  if (path === undefined) {
    return [];
  }
  const fail = (message: string): Problem[] => [{ page: SITE, check: 'shown-list', message }];
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch {
    return fail(`${path} is missing; run \`bun run build\` first`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return fail(`${path} is not valid JSON`);
  }
  if (!isShownFile(parsed)) {
    return fail(`${path} does not hold { builtAt, numbers }`);
  }
  const builtAt = Date.parse(parsed.builtAt);
  if (Number.isNaN(builtAt)) {
    return fail(`${path} has a builtAt that is not a time`);
  }
  // One second of slack for file-system time resolution.
  if (site.indexMtimeMs !== null && builtAt < site.indexMtimeMs - STALE_SLACK_MS) {
    return fail(`${path} is older than dist/index.html; run \`bun run build\` again`);
  }
  return compareShown(site.pages, parsed.numbers);
}
