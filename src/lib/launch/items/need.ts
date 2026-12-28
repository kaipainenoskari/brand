import {
  CLAIMS_BY_HAND,
  ENTRIES_BY_HAND,
  identityByHand,
  linksByHand,
  PAGE_MISSING,
  UNKNOWN,
} from '../copy.ts';
import { quote } from '../text.ts';
import type { ItemProblem, LaunchInputs, Loaded, PageFacts, PagesFacts } from '../types.ts';

/**
 * The only way an item gets an input or a page (u9 BR1.8, NFR10.41), and the
 * `BY HAND` line of items 1 to 4, which the guard in `index.ts` needs even
 * after an item threw. A file of its own, so no item imports `index.ts`. Pure.
 */

/** The value of an input, or the error that stopped it, thrown for the item's guard. */
export function need<T>(input: Loaded<T>): T {
  if (!input.ok) {
    throw input.error;
  }
  return input.value;
}

/** A page's path in `dist/`: `/about` is `about/index.html`. */
export function pageFile(id: string): string {
  return id === '/' ? 'index.html' : `${id.slice(1)}/index.html`;
}

export function needPage(pages: PagesFacts, id: string): PageFacts | ItemProblem {
  return pages.pages.get(id) ?? { place: pageFile(id), message: PAGE_MISSING };
}

export function isMissing(page: PageFacts | ItemProblem): page is ItemProblem {
  return 'message' in page;
}

/** The LinkedIn part of an item (BR2.5, BR3.3, BR4.3, BR5.4); items 5 to 8 have none. */
export function byHandLine(number: number, brand: LaunchInputs['brand']): string | undefined {
  const profile = brand.ok ? brand.value.data.profile : undefined;
  const shown = (value: string | undefined) => (value === undefined ? UNKNOWN : quote(value));
  switch (number) {
    case 1:
      return identityByHand(shown(profile?.currentRole));
    case 2:
      return ENTRIES_BY_HAND;
    case 3:
      return CLAIMS_BY_HAND;
    case 4:
      return linksByHand(shown(profile?.links.site), shown(profile?.links.github));
    default:
      return undefined;
  }
}
