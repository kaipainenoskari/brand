import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { main } from '../../scripts/launch/run.ts';
import { DEFAULT_LOCATION } from '../../src/lib/receipts/facts/index.ts';
import { buildFixture, golden, removeFixtures, rewrite, runDeps } from './fixture.ts';

/** The command (u9 BR1.2 to BR1.6, BR10.3; NFR10.39, NFR10.42, NFR10.45, NFR10.46). */

const ITEM_LINE = /^(?:PASS|FAIL) {3}\d\. /;
let root: string;

beforeAll(async () => {
  root = (await buildFixture('main')).root;
});
afterAll(removeFixtures);

describe('a run where everything passes', () => {
  it('prints the golden report to the standard output and gives 0', async () => {
    const { deps, lines, errors } = runDeps(root);
    expect(await main([], deps)).toBe(0);
    expect(`${lines.join('\n')}\n`).toBe(golden('report-pass.txt'));
    expect(errors).toEqual([]);
  });

  it('calls the ports in order, and the check exactly once', async () => {
    const { deps, calls } = runDeps(root);
    await main([], deps);
    expect(calls).toEqual(['now', 'staleness', 'check', 'load']);
  });

  it('is not changed by a warning that the check printed itself', async () => {
    const { deps, lines } = runDeps(root, {
      check: () => {
        // The child writes to the terminal; launch gets one word (BR10.3).
        lines.push('diagrams: warning: a label was cut');
        return Promise.resolve('passed');
      },
    });
    expect(await main([], deps)).toBe(0);
    expect(lines.filter((line) => line.startsWith('PASS'))).toHaveLength(8);
  });
});

describe('a run that stops', () => {
  it('refuses an argument before any port is called', async () => {
    const { deps, calls, lines, errors } = runDeps(root);
    expect(await main(['--fast', 'x'], deps)).toBe(1);
    expect(errors).toEqual(["Launch check takes no options: '--fast'"]);
    expect([...calls, ...lines]).toEqual([]);
  });

  it('prints a strange argument safely', async () => {
    const { deps, errors } = runDeps(root);
    await main([`\u001b[31m${'x'.repeat(100)}`], deps);
    expect(errors).toEqual([`Launch check takes no options: '${'x'.repeat(80)}\u2026'`]);
  });

  it('at a failed check prints only the stop line', async () => {
    const { deps, calls, lines, errors } = runDeps(root, {
      check: () => Promise.resolve('failed'),
    });
    expect(await main([], deps)).toBe(1);
    expect(errors).toEqual([
      'Launch check stopped: bun run check failed. Fix it and run bun run launch again.',
    ]);
    expect(lines).toEqual([]);
    expect(calls).not.toContain('load');
  });

  it('at Ctrl+C gives 130', async () => {
    const { deps, lines, errors } = runDeps(root, {
      check: () => Promise.resolve('interrupted'),
    });
    expect(await main([], deps)).toBe(130);
    expect(errors).toEqual(['Launch check interrupted']);
    expect(lines).toEqual([]);
  });

  it('at an error outside the items gives its message and 1', async () => {
    const { deps, errors } = runDeps(root, {
      load: () => Promise.reject(new Error('disk is gone')),
    });
    expect(await main([], deps)).toBe(1);
    expect(errors).toEqual(['Launch check failed: disk is gone']);
  });
});

describe('a run that fails an item', () => {
  it('gives 1 with the whole report', async () => {
    const built = await buildFixture('main-fail');
    await rm(join(built.root, 'dist/record/index.html'));
    const { deps, lines } = runDeps(built.root);
    expect(await main([], deps)).toBe(1);
    expect(lines.filter((line) => ITEM_LINE.test(line))).toHaveLength(8);
    expect(lines.at(-1)).toBe(
      'Launch check: 6 of 8 automatic items pass; 24 by-hand items to confirm',
    );
  });

  it('keeps an error from the staleness for item 8, after the check ran', async () => {
    const { deps, calls, lines } = runDeps(root, {
      staleness: () => Promise.reject(new Error('demo.md: bad line')),
    });
    expect(await main([], deps)).toBe(1);
    expect(calls).toEqual(['now', 'staleness', 'check', 'load']);
    const items = lines.filter((line) => ITEM_LINE.test(line));
    expect(items.map((line) => line.slice(0, 4))).toEqual([
      ...Array.from({ length: 7 }, () => 'PASS'),
      'FAIL',
    ]);
    expect(lines).toContain('        could not check: demo.md: bad line');
  });

  it('keeps a malformed record file for item 8 with the real sources', async () => {
    const built = await buildFixture('main-record');
    // A file no page links to, so item 6 stays out of it.
    await rewrite(
      built.root,
      `${DEFAULT_LOCATION.recordPath}/construction/u1-demo/functional-design/reviews/review-01.md`,
      (text) => text.replace('**Verdict:** READY', '**Verdict:** PERHAPS'),
    );
    const { deps, lines } = runDeps(built.root);
    expect(await main([], deps)).toBe(1);
    expect(lines.filter((line) => line.startsWith('FAIL'))).toEqual([
      'FAIL   8. Receipts are current',
    ]);
  });
});

it('runs nothing when it is imported', () => {
  // The import at the top of this file ran under Vitest, where import.meta.main is not true.
  expect(process.exitCode).toBeUndefined();
});
