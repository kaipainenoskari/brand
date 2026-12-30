import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { byHandGroups } from '../../src/lib/launch/by-hand.ts';
import { runItems } from '../../src/lib/launch/items/index.ts';
import { exitCode, reportLines } from '../../src/lib/launch/report.ts';
import type { CheckItem, LaunchInputs } from '../../src/lib/launch/types.ts';
import { changePage, golden, loadFixture, removeFixtures } from './fixture.ts';

/** The report and the exit code (u9 BR1.6, BR10.1, BR10.2; NFR2.11, NFR13.11). */

let inputs: LaunchInputs;

beforeAll(async () => {
  inputs = await loadFixture('report');
});
afterAll(removeFixtures);

function report(from: LaunchInputs): string {
  return `${reportLines(runItems(from), byHandGroups(from), 'C:\\not-used').join('\n')}\n`;
}

/** One wrong date, and one leftover file. */
function withFaults(): LaunchInputs {
  const changed = changePage(inputs, '/about', (page) => {
    const row = page.rows.find((one) => one.id === 'first-job');
    if (row !== undefined) row.dates = ['2022-03 \u2013 2023-11'];
  });
  return { ...changed, leftovers: { ok: true, value: ['out/.linkedin.md.tmp'] } };
}

const item = (status: CheckItem['status'], number = 1): CheckItem => ({
  number,
  name: 'x',
  status,
  problems: [],
  notes: [],
});
const eight = (failing: number): CheckItem[] =>
  Array.from({ length: 8 }, (_, index) => item(index < failing ? 'FAIL' : 'PASS', index + 1));

describe('the golden reports', () => {
  it('match when everything passes: four BY HAND lines and 24 boxes', () => {
    const text = report(inputs);
    expect(text).toBe(golden('report-pass.txt'));
    expect(text.match(/^ {2}BY HAND {2}/gm)).toHaveLength(4);
    expect(text.match(/^ {2}\[ \] /gm)).toHaveLength(24);
  });

  it('match with one FAIL, its note and its BY HAND line', () => {
    expect(report(withFaults())).toBe(golden('report-fail.txt'));
  });

  it('hold no escape character', () => {
    expect(report(inputs) + report(withFaults())).not.toContain('\u001b');
  });
});

describe('the summary', () => {
  const summaryOf = (items: CheckItem[], boxes: boolean[]) =>
    reportLines(items, [{ title: 't', lines: boxes.map((box) => ({ text: 'x', box })) }], '.').at(
      -1,
    );

  it('counts the passed items and the printed boxes only', () => {
    expect(summaryOf(eight(3), [true, false, true])).toBe(
      'Launch check: 5 of 8 automatic items pass; 2 by-hand items to confirm',
    );
  });

  it('says ready only when all eight pass, and still counts the boxes', () => {
    expect(summaryOf(eight(0), [true])).toBe(
      'Launch check: 8 of 8 automatic items pass; 1 by-hand items to confirm. Ready once the by-hand items are done.',
    );
  });
});

describe('the exit code', () => {
  it('is 0 only when all eight items pass', () => {
    expect(exitCode(eight(0))).toBe(0);
    expect(exitCode(eight(1))).toBe(1);
  });

  it('is 1 for fewer than eight items', () => {
    expect(exitCode([])).toBe(1);
    expect(exitCode(eight(0).slice(1))).toBe(1);
  });
});

it('cleans every line and removes the repository folder', () => {
  const root = 'C:\\work\\brand';
  const items: CheckItem[] = [
    {
      ...item('FAIL'),
      problems: [{ place: 'C:\\work\\brand\\dist\\index.html', message: 'two\nlines\u001b[31m' }],
    },
  ];
  expect(reportLines(items, [], root)).toContain('        dist/index.html: two lines');
});
