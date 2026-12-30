import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { LaunchInputs, ShownFacts } from '../../../src/lib/launch/types.ts';
import {
  change,
  changeBrand,
  failing,
  loadFixture,
  problemsOf,
  removeFixtures,
  STARTED_AT,
  value,
} from '../fixture.ts';

/** Item 5 (u9 BR6.1, BR6.2; NFR13.8). */

const NOT_FRESH = "shown numbers not from this run's build";
let inputs: LaunchInputs;

beforeAll(async () => {
  inputs = await loadFixture('numbers');
});
afterAll(removeFixtures);

function changeShown(edit: (shown: ShownFacts) => void): LaunchInputs {
  return change(inputs, (copy) => {
    edit(value(copy.shown));
  });
}

/** A number the build could not draw, as U5 records it. */
function undrawn(page: string, key: string, reason: string): ShownFacts['unresolved'][number] {
  return { page, key, label: 'steps', source: { kind: 'findings', measure: 'total' }, reason };
}

it('passes with clean numbers and an empty unresolved list', () => {
  expect(value(inputs.shown).numbers.length).toBeGreaterThan(2);
  expect(problemsOf(inputs, 5)).toEqual([]);
});

describe('the proof rules', () => {
  it('fail a number that differs from the export', () => {
    const changed = changeShown((shown) => {
      const [first] = shown.numbers;
      if (first !== undefined) first.value += 1;
    });
    expect(failing(changed)).toEqual([5]);
    expect(problemsOf(changed, 5)).toHaveLength(1);
    expect(problemsOf(changed, 5)[0]).toMatch(
      /^receipts: untraceable-number: page \/: "decisions" shows \d+ but the export counts \d+$/,
    );
  });

  it('fail a claim whose receipt is not in the export', () => {
    const changed = changeBrand(inputs, (data) => {
      const [first] = data.claims;
      if (first !== undefined) first.receiptKeys = ['no-such-receipt'];
    });
    expect(failing(changed)).toEqual([5]);
    expect(problemsOf(changed, 5)).toEqual([
      'receipts: missing-receipt: claim "ownership" has no receipt for "no-such-receipt"',
    ]);
  });

  it('fail when only two claims are backed', () => {
    const changed = changeBrand(inputs, (data) => {
      for (const claim of data.claims.slice(0, 2)) claim.receiptKeys = ['no-such-receipt'];
    });
    expect(failing(changed)).toEqual([5]);
    expect(problemsOf(changed, 5)).toContain(
      'receipts: too-few-receipts: only 2 claims are counted or summary-only; at least 3 are needed',
    );
  });
});

describe('a number the build could not draw', () => {
  it('fails in the words of the build', () => {
    const changed = changeShown((shown) => {
      shown.unresolved = [undrawn('/work', 'step:x.reviews', 'not in the export')];
    });
    expect(failing(changed)).toEqual([5]);
    expect(problemsOf(changed, 5)).toEqual([
      'receipts: untraceable-number: page /work: step:x.reviews is not in the export',
    ]);
  });

  it('is one problem each, for three', () => {
    const changed = changeShown((shown) => {
      shown.unresolved = [
        undrawn('/work', 'c', 'no room'),
        undrawn('/', 'a', 'not in the export'),
        undrawn('/work', 'b', 'no room'),
      ];
    });
    expect(problemsOf(changed, 5)).toEqual([
      'receipts: untraceable-number: page /: a is not in the export',
      'receipts: untraceable-number: page /work: b was not drawn: no room',
      'receipts: untraceable-number: page /work: c was not drawn: no room',
    ]);
  });
});

describe('a list that is not from this run', () => {
  it('fails with one line when it did not load, whatever the reason', () => {
    const changed = change(inputs, (copy) => {
      copy.shown = { ok: false, error: new Error('missing, malformed or without unresolved') };
    });
    expect(failing(changed)).toEqual([5]);
    expect(problemsOf(changed, 5)).toEqual([NOT_FRESH]);
  });

  it('fails when it was built one second before the start, and no proof rule runs', () => {
    const changed = changeShown((shown) => {
      shown.builtAtMs = STARTED_AT - 1000;
      shown.unresolved = [undrawn('/', 'a', 'not in the export')];
    });
    expect(problemsOf(changed, 5)).toEqual([NOT_FRESH]);
  });

  it('passes when it was built at the very start', () => {
    const changed = changeShown((shown) => {
      shown.builtAtMs = STARTED_AT;
    });
    expect(failing(changed)).toEqual([]);
  });
});

it('fails when the build showed no number at all', () => {
  const changed = changeShown((shown) => {
    shown.numbers = [];
  });
  expect(failing(changed)).toEqual([5]);
  expect(problemsOf(changed, 5)).toEqual(['nothing to compare: no shown numbers']);
});
