import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runItems } from '../../../src/lib/launch/items/index.ts';
import type { LaunchInputs, RowFacts } from '../../../src/lib/launch/types.ts';
import {
  changeBrand,
  changePage,
  failing,
  loadFixture,
  problemsOf,
  removeFixtures,
  type EditablePage,
} from '../fixture.ts';

/** Item 2 (u9 BR3.1 to BR3.3). */

let inputs: LaunchInputs;

beforeAll(async () => {
  inputs = await loadFixture('entries');
});
afterAll(removeFixtures);

function changeRow(id: string, edit: (row: RowFacts) => void): LaunchInputs {
  return changePage(inputs, '/about', (page) => {
    const row = page.rows.find((one) => one.id === id);
    if (row === undefined) {
      throw new Error(`no row ${id}`);
    }
    edit(row);
  });
}

function expectOnly(changed: LaunchInputs, lines: string[]): void {
  expect(failing(changed)).toEqual([2]);
  expect(problemsOf(changed, 2)).toEqual(lines.map((line) => `about/index.html: ${line}`));
}

it('passes on the complete fixture, with its note and LinkedIn line', () => {
  const item = runItems(inputs)[1];
  expect(item).toMatchObject({
    status: 'PASS',
    problems: [],
    notes: ['README: not in the README, by design (it mirrors Home)'],
    byHandLine:
      'Confirm on LinkedIn: each experience section matches out/linkedin.md, and education matches the About page',
  });
});

describe('a row', () => {
  const edit = (change: (page: EditablePage) => void) => changePage(inputs, '/about', change);

  it('that is missing fails', () => {
    expectOnly(
      edit((page) => {
        page.rows = page.rows.filter((row) => row.id !== 'first-job');
      }),
      ['experience first-job is missing'],
    );
  });

  it('that brand data does not have fails', () => {
    expectOnly(
      edit((page) => {
        const [row] = page.rows;
        if (row !== undefined) page.rows.push({ ...row, id: 'stranger' });
      }),
      ['experience stranger is not in brand data'],
    );
  });

  it('that is there twice fails', () => {
    expectOnly(
      edit((page) => {
        page.rows.push(...page.rows.slice(2));
      }),
      ['more than one education msc'],
    );
  });

  it('that swapped places with another fails', () => {
    expectOnly(
      edit((page) => {
        const [first, second, ...rest] = page.rows;
        if (first !== undefined && second !== undefined) page.rows = [second, first, ...rest];
      }),
      ['experience example-oy is out of order', 'experience first-job is out of order'],
    );
  });
});

describe('a part of a row', () => {
  it('that changed fails with both texts', () => {
    expectOnly(
      changeRow('first-job', (row) => {
        row.summary = ['Learned.'];
      }),
      ["experience first-job: summary is 'Learned.', expected 'Learned to ship.'"],
    );
  });

  it('fails when an ongoing entry does not end with the word for now', () => {
    expectOnly(
      changeRow('example-oy', (row) => {
        row.dates = ['2024-01 \u2013 2026-12'];
      }),
      ["experience example-oy: dates are '2024-01 \u2013 2026-12', expected '2024-01 \u2013 now'"],
    );
  });

  it('that is missing or there twice fails', () => {
    expectOnly(
      changeRow('msc', (row) => {
        row.subtitle = [];
        row.title = ['MSc', 'MSc'];
      }),
      ['education msc: more than one title', 'education msc: subtitle not found'],
    );
  });

  it('that education rows never have fails: a stray summary', () => {
    expectOnly(
      changeRow('msc', (row) => {
        row.summary = ['With honours.'];
      }),
      ['education msc: summary is not in brand data'],
    );
  });
});

it('fails with nothing to compare; items 1 and 7 need a current position too', () => {
  const changed = changePage(
    changeBrand(inputs, (data) => {
      data.experience = [];
      data.education = [];
    }),
    '/about',
    (page) => {
      page.rows = [];
    },
  );
  expect(failing(changed)).toEqual([1, 2, 7]);
  expect(problemsOf(changed, 2)).toEqual([
    'src/data/brand.yaml: nothing to compare: no education entries',
    'src/data/brand.yaml: nothing to compare: no experience entries',
  ]);
});
