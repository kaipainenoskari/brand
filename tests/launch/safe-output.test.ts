import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { main } from '../../scripts/launch/run.ts';
import { createSources, defaultPaths } from '../../scripts/launch/sources.ts';
import { byHandGroups } from '../../src/lib/launch/by-hand.ts';
import { runItems } from '../../src/lib/launch/items/index.ts';
import { reportLines } from '../../src/lib/launch/report.ts';
import type { LaunchInputs } from '../../src/lib/launch/types.ts';
import {
  buildFixture,
  changeBrand,
  changeReadme,
  removeFixtures,
  runDeps,
  STARTED_AT,
} from './fixture.ts';

/** What reaches the terminal (u9 BR10.4; NFR6.20, NFR6.21). */

// Built from parts, so no file holds a plain address.
const AT = String.fromCharCode(0x40);
const ADDRESS = `first.last${AT}example.test`;
const MASKED = 'first.last(at)example.test';

let root: string;
let inputs: LaunchInputs;

beforeAll(async () => {
  root = (await buildFixture('safe-output')).root;
  inputs = await createSources(defaultPaths(root)).load(STARTED_AT);
});
afterAll(removeFixtures);

const report = (from: LaunchInputs) => reportLines(runItems(from), byHandGroups(from), root);

function expectMasked(lines: readonly string[]): void {
  const text = lines.join('\n');
  expect(text).not.toContain(AT);
  expect(text.toLowerCase()).toContain(MASKED);
}

it('leaves normal text unchanged', () => {
  const text = report(inputs).join('\n');
  expect(text).toContain("the current position's title is 'Software Engineer'");
  expect(text).toContain("the site 'https://example.test/' and GitHub");
});

describe('an address', () => {
  it('in the identity line is masked', () => {
    expectMasked(
      report(
        changeBrand(inputs, (data) => {
          data.profile.identityLine = `Write to ${ADDRESS}.`;
        }),
      ),
    );
  });

  it('in the README is masked', () => {
    expectMasked(
      report(
        changeReadme(inputs, (text) =>
          text.replace('## Now\n\nSoftware Engineer', `## Now\n\n${ADDRESS}`),
        ),
      ),
    );
  });

  it('in upper case is masked', () => {
    expectMasked(
      report(
        changeBrand(inputs, (data) => {
          data.profile.currentRole = ADDRESS.toUpperCase();
        }),
      ),
    );
  });

  it('across character 80 leaves no half that still has its sign', () => {
    const line = `${'x'.repeat(69)} ${ADDRESS}`;
    expect(line.indexOf(AT)).toBe(80);
    const text = report(
      changeBrand(inputs, (data) => {
        data.profile.identityLine = line;
      }),
    ).join('\n');
    expect(text).not.toContain(AT);
    expect(text).toContain(`${'x'.repeat(69)} first.last\u2026'`);
  });

  it('in a thrown error is masked, in an item and in the last line', async () => {
    const thrown = () => Promise.reject(new Error(`no reply from ${ADDRESS}`));
    const item = runDeps(root, { staleness: thrown });
    await main([], item.deps);
    expectMasked(item.lines);
    const outside = runDeps(root, { load: thrown });
    await main([], outside.deps);
    expect(outside.errors).toEqual([`Launch check failed: no reply from ${MASKED}`]);
  });
});

it('one hostile error becomes one clean line, without the folder and without a stack', () => {
  const error = new Error(`first\nsecond \u001b[31mred\u001b[0m in ${root}\\src\\data\\brand.yaml`);
  error.stack = `${error.message}\n    at somewhere (secret-stack.ts:1:1)`;
  const lines = report({ ...inputs, staleness: { kind: 'error', error } });
  expect(lines).toContain('        could not check: first second red in src/data/brand.yaml');
  const text = lines.join('\n');
  expect(text).not.toContain('secret-stack');
  expect(text).not.toContain('\u001b');
  expect(text).not.toContain('safe-output');
  expect(lines.filter((line) => line.includes('\n'))).toEqual([]);
});
