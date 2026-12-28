import { afterAll, beforeAll, expect, it } from 'vitest';
import type { LaunchInputs, Staleness } from '../../../src/lib/launch/types.ts';
import { failing, loadFixture, problemsOf, removeFixtures } from '../fixture.ts';

/** Item 8 (u9 BR9.1). */

let inputs: LaunchInputs;

beforeAll(async () => {
  inputs = await loadFixture('receipts');
});
afterAll(removeFixtures);

it('passes when the export is current', () => {
  expect(inputs.staleness.kind).toBe('current');
  expect(problemsOf(inputs, 8)).toEqual([]);
});

const cases: [string, Staleness, string][] = [
  [
    'a stale export',
    { kind: 'stale' },
    'receipts: export is stale; run bun run receipts, then commit',
  ],
  [
    'a missing audit log',
    { kind: 'audit-missing' },
    "receipts: audit log not found; the export can't be checked",
  ],
  [
    'an error',
    { kind: 'error', error: new Error('demo.md:3 cannot be read') },
    'could not check: demo.md:3 cannot be read',
  ],
];

it.each(cases)('fails for %s with its own line', (_name, staleness, line) => {
  const changed = { ...inputs, staleness };
  expect(failing(changed)).toEqual([8]);
  expect(problemsOf(changed, 8)).toEqual([line]);
});
