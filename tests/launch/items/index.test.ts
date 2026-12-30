import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ITEMS, runItems } from '../../../src/lib/launch/items/index.ts';
import type { ItemCheck, LaunchInputs } from '../../../src/lib/launch/types.ts';
import { loadFixture, removeFixtures } from '../fixture.ts';

/** The fixed list of eight and the guard around each item (u9 BR1.5; NFR10.41, NFR13.9). */

let inputs: LaunchInputs;

beforeAll(async () => {
  inputs = await loadFixture('items');
});
afterAll(removeFixtures);

/** The eight items with some of them replaced. */
function replaced(numbers: readonly number[], check: ItemCheck) {
  return ITEMS.map(([number, item]) => [number, numbers.includes(number) ? check : item] as const);
}

it('runs the eight items in order, and all pass on the complete fixture', () => {
  const items = runItems(inputs);
  expect(items.map((item) => `${item.status} ${item.number}. ${item.name}`)).toEqual([
    'PASS 1. Identity line and current role match',
    'PASS 2. Experience and education entries match',
    'PASS 3. Every claim links to its proof',
    'PASS 4. Site, GitHub profile and LinkedIn link to each other',
    'PASS 5. No untraceable number, enough receipts',
    'PASS 6. Guides and Work link both ways; guides stand alone',
    'PASS 7. Nothing left in draft',
    'PASS 8. Receipts are current',
  ]);
});

describe('an item that throws', () => {
  it('fails alone, and the others still report', () => {
    const items = runItems(
      inputs,
      replaced([2], () => {
        throw new Error('no rows here');
      }),
    );
    expect(items.map((item) => item.status)).toEqual([
      'PASS',
      'FAIL',
      'PASS',
      'PASS',
      'PASS',
      'PASS',
      'PASS',
      'PASS',
    ]);
    expect(items[1]?.problems).toEqual([{ place: '', message: 'could not check: no rows here' }]);
  });

  it('may throw something that is not an Error', () => {
    const items = runItems(
      inputs,
      replaced([5], () => {
        throw 'just text';
      }),
    );
    expect(items[4]?.problems).toEqual([{ place: '', message: 'could not check: just text' }]);
  });

  it('keeps the BY HAND line of items 1 to 4, and only theirs', () => {
    const items = runItems(
      inputs,
      replaced([1, 2, 3, 4, 5], () => {
        throw new Error('x');
      }),
    );
    expect(items.map((item) => item.byHandLine !== undefined)).toEqual([
      true,
      true,
      true,
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(items[0]?.byHandLine).toContain("'Software Engineer'");
  });
});

it('writes unknown in the BY HAND lines when brand data did not load', () => {
  const items = runItems({ ...inputs, brand: { ok: false, error: new Error('no brand data') } });
  expect(items[0]?.byHandLine).toContain("title is 'unknown'");
  expect(items[3]?.byHandLine).toBe(
    "Confirm on LinkedIn: contact info lists the site 'unknown' and GitHub 'unknown'",
  );
  expect(items.filter((item) => item.status === 'FAIL').map((item) => item.number)).toEqual([
    1, 2, 3, 4, 5, 7,
  ]);
});

it('sorts problems by place, then message, by code unit', () => {
  const [item] = runItems(inputs, [
    [
      8,
      () => ({
        problems: [
          { place: 'b', message: 'a' },
          { place: 'a', message: '\u00e4' },
          { place: 'a', message: 'z' },
          { place: 'a', message: 'Z' },
          { place: 'B', message: 'a' },
        ],
        notes: [],
      }),
    ],
  ]);
  expect(item?.problems.map(({ place, message }) => place + message)).toEqual([
    'Ba',
    'aZ',
    'az',
    'a\u00e4',
    'ba',
  ]);
});
