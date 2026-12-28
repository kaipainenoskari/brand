import { couldNotCheck, ITEM_NAMES } from '../copy.ts';
import { errorText } from '../text.ts';
import type { CheckItem, ItemCheck, ItemProblem, LaunchInputs } from '../types.ts';
import { claimsItem } from './claims.ts';
import { draftsItem } from './drafts.ts';
import { entriesItem } from './entries.ts';
import { guidesItem } from './guides.ts';
import { identityItem } from './identity.ts';
import { linksItem } from './links.ts';
import { byHandLine } from './need.ts';
import { numbersItem } from './numbers.ts';
import { receiptsItem } from './receipts.ts';

/** The eight items, in number order (u9 functional-spec W2). */
export const ITEMS: readonly (readonly [number, ItemCheck])[] = [
  [1, identityItem],
  [2, entriesItem],
  [3, claimsItem],
  [4, linksItem],
  [5, numbersItem],
  [6, guidesItem],
  [7, draftsItem],
  [8, receiptsItem],
];

/** By code unit, never by language, so the order is the same on every computer. */
function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function byPlaceThenMessage(a: ItemProblem, b: ItemProblem): number {
  return compareText(a.place, b.place) || compareText(a.message, b.message);
}

/** One item in its own guard: a throw becomes a failure of that item alone (BR1.5). */
function runItem(inputs: LaunchInputs, number: number, check: ItemCheck): CheckItem {
  let result: ReturnType<ItemCheck>;
  try {
    result = check(inputs);
  } catch (error) {
    result = { problems: [{ place: '', message: couldNotCheck(errorText(error)) }], notes: [] };
  }
  const line = byHandLine(number, inputs.brand);
  return {
    number,
    name: ITEM_NAMES[number - 1] ?? '',
    status: result.problems.length === 0 ? 'PASS' : 'FAIL',
    problems: [...result.problems].sort(byPlaceThenMessage),
    notes: result.notes,
    ...(line === undefined ? {} : { byHandLine: line }),
  };
}

/** Every item, in order, whatever the earlier ones found. */
export function runItems(inputs: LaunchInputs, items = ITEMS): CheckItem[] {
  return items.map(([number, check]) => runItem(inputs, number, check));
}
