import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { main } from '../../scripts/launch/run.ts';
import { createSources, defaultPaths } from '../../scripts/launch/sources.ts';
import { runItems } from '../../src/lib/launch/items/index.ts';
import { buildFixture, removeFixtures, rewrite, runDeps, STARTED_AT } from './fixture.ts';

/** Windows and Linux give the same report (NFR10.43). */

const TEXT_FILES = [
  'out/github/README.md',
  'out/github/fields.json',
  'src/data/aidlc-terms.yaml',
  'src/content/guides/agent-graphs.md',
  'src/content/guides/loops.md',
  'src/content/notes/code-review.md',
  'src/content/notes/lint-rules.md',
  'src/content/notes/workflows-tried.md',
];

let root: string;

beforeAll(async () => {
  root = (await buildFixture('line-ends')).root;
  // Faults with a line number, a README value and a missing page, so the output has places.
  await rewrite(root, 'src/content/guides/loops.md', (text) =>
    text.replace('Every step', 'Every Bolt'),
  );
  await rewrite(root, 'out/github/README.md', (text) =>
    text.replace('## Now\n\nSoftware Engineer', '## Now\n\nEngineer'),
  );
});
afterAll(removeFixtures);

async function output(): Promise<string[]> {
  const { deps, lines } = runDeps(root);
  expect(await main([], deps)).toBe(1);
  return lines;
}

it('LF and CRLF files give the same output', async () => {
  for (const path of TEXT_FILES) {
    // A Windows checkout may hold CRLF already; start from LF.
    const text = await readFile(join(root, path), 'utf8');
    if (text.includes('\r\n')) {
      await rewrite(root, path, (before) => before.replace(/\r\n/g, '\n'));
    }
  }
  const lf = await output();
  for (const path of TEXT_FILES) {
    await rewrite(root, path, (text) => text.replace(/\n/g, '\r\n'));
  }
  expect(await output()).toEqual(lf);
  expect(lf).toContain(
    "        src/content/guides/loops.md: line 12: AI-DLC term 'Bolt' in the general part",
  );
  expect(lf).toContain(
    "        out/github/README.md: Now line is 'Engineer', expected 'Software Engineer'",
  );
});

it('no printed place holds a backslash', async () => {
  const inputs = await createSources(defaultPaths(root)).load(STARTED_AT);
  const places = runItems(inputs).flatMap((item) => item.problems.map((problem) => problem.place));
  expect(places.length).toBeGreaterThan(1);
  expect(places.filter((place) => place.includes('\\'))).toEqual([]);
});
