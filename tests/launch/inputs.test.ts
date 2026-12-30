import { existsSync } from 'node:fs';
import { cp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { main } from '../../scripts/launch/run.ts';
import { DEFAULT_LOCATION } from '../../src/lib/receipts/facts/index.ts';
import { buildFixture, put, removeFixtures, rewrite, runDeps, UNPARSABLE } from './fixture.ts';

/**
 * One case per row of NFR10.41's table: a missing or malformed input fails
 * the items that need it, with its own line, and nothing else. Every case
 * breaks one input of the fixture and runs the real `main`. What it touched is
 * then put back from a clean second fixture, because a new build per case
 * would add ten seconds to `bun run check`; the last test proves that no case
 * left anything behind.
 */

let root: string;
let clean: string;
/** What the running case broke, as paths under the root. */
const touched: string[] = [];

beforeAll(async () => {
  root = (await buildFixture('inputs')).root;
  clean = (await buildFixture('inputs-clean')).root;
});
afterEach(async () => {
  for (const path of touched.splice(0)) {
    await rm(join(root, path), { recursive: true, force: true });
    if (existsSync(join(clean, path))) {
      await cp(join(clean, path), join(root, path), { recursive: true });
    }
  }
});
afterAll(removeFixtures);

type Break = () => Promise<void>;
/** The items that fail, each with a part of the line it must print. */
type Expected = Record<number, string>;

const RECORD = DEFAULT_LOCATION.recordPath;
const REVIEW = `${RECORD}/construction/u1-demo/functional-design/reviews/review-01.md`;
const GUIDES = ['src/content/guides/agent-graphs.md', 'src/content/guides/loops.md'];
const NOT_BUILT = 'page not built or not readable';
const NOT_FRESH = "shown numbers not from this run's build";

const without =
  (...paths: string[]): Break =>
  async () => {
    touched.push(...paths);
    for (const path of paths) {
      // No `force`: a path that is not there must stop the test.
      await rm(join(root, path), { recursive: true });
    }
  };
const holding =
  (path: string, text: string): Break =>
  async () => {
    touched.push(path);
    await put(root, path, text);
  };

/** The same line for several items. */
const all = (items: readonly number[], line: string): Expected =>
  Object.fromEntries(items.map((item) => [item, line]));
const unchecked = (items: readonly number[], file: string) =>
  all(items, `could not check: .*${file.replace(/[.]/g, '\\.')}`);
const notBuilt = (items: readonly number[], file: string) =>
  all(items, `${file.replace(/[.]/g, '\\.')}: ${NOT_BUILT}`);

const cases: [string, Break, Expected][] = [
  [
    'no brand data',
    without('src/data/brand.yaml'),
    unchecked([1, 2, 3, 4, 5, 7], 'src/data/brand.yaml'),
  ],
  [
    'malformed brand data',
    holding('src/data/brand.yaml', 'profile: ['),
    unchecked([1, 2, 3, 4, 5, 7], 'src/data/brand.yaml'),
  ],
  [
    'a malformed guide',
    holding(GUIDES[1] ?? '', 'no front matter'),
    unchecked([6, 7], 'src/content/guides/loops.md'),
  ],
  [
    'a malformed note',
    holding('src/content/notes/lint-rules.md', 'no front matter'),
    unchecked([6, 7], 'src/content/notes/lint-rules.md'),
  ],
  [
    'no term list',
    without('src/data/aidlc-terms.yaml'),
    unchecked([6, 7], 'src/data/aidlc-terms.yaml'),
  ],
  [
    'a malformed term list',
    holding('src/data/aidlc-terms.yaml', 'terms: ['),
    unchecked([6, 7], 'src/data/aidlc-terms.yaml'),
  ],
  [
    'one of the two guides missing',
    without(GUIDES[1] ?? ''),
    all([6, 7], "could not check: .*no guide uses workAnchor '#loop'"),
  ],
  [
    'both guides missing',
    without(...GUIDES),
    { 6: 'nothing to compare: no guides', 7: '0 guides published; launch needs 2' },
  ],
  [
    'two of the three notes missing',
    without('src/content/notes/lint-rules.md', 'src/content/notes/workflows-tried.md'),
    { 7: '1 notes published; launch needs 2' },
  ],
  ['no export', without('src/data/receipts.json'), unchecked([5, 6, 8], 'src/data/receipts.json')],
  [
    'a malformed export',
    holding('src/data/receipts.json', '{"receipts": 1}'),
    unchecked([5, 6, 8], 'src/data/receipts.json'),
  ],
  ['no shown numbers', without('.astro/shown-numbers.json'), { 5: NOT_FRESH }],
  ['malformed shown numbers', holding('.astro/shown-numbers.json', '{'), { 5: NOT_FRESH }],
  ['no README', without('out/github/README.md'), unchecked([1, 3, 4], 'out/github/README.md')],
  [
    'no profile fields',
    without('out/github/fields.json'),
    unchecked([1, 4], 'out/github/fields.json'),
  ],
  [
    'malformed profile fields',
    holding('out/github/fields.json', '{'),
    unchecked([1, 4], 'out/github/fields.json'),
  ],
  [
    'a malformed LinkedIn snapshot',
    holding('out/linkedin-published.json', '{'),
    unchecked([7], 'out/linkedin-published.json'),
  ],
  [
    'a malformed record file',
    async () => {
      touched.push(REVIEW);
      await rewrite(root, REVIEW, (text) =>
        text.replace('**Verdict:** READY', '**Verdict:** PERHAPS'),
      );
    },
    unchecked([8], 'review-01.md'),
  ],
  [
    'no audit folder',
    without(`${RECORD}/audit`),
    { 8: "receipts: audit log not found; the export can't be checked" },
  ],
  ['no Home page', without('dist/index.html'), notBuilt([1, 3, 4], 'index.html')],
  [
    'an unreadable Home page',
    holding('dist/index.html', UNPARSABLE),
    notBuilt([1, 3, 4], 'index.html'),
  ],
  ['no About page', without('dist/about/index.html'), notBuilt([1, 2, 3, 4], 'about/index.html')],
  [
    'an unreadable About page',
    holding('dist/about/index.html', UNPARSABLE),
    notBuilt([1, 2, 3, 4], 'about/index.html'),
  ],
  ['no full record page', without('dist/record/index.html'), notBuilt([3, 6], 'record/index.html')],
  ['no Work page', without('dist/work/index.html'), notBuilt([4], 'work/index.html')],
  ['no Guides page', without('dist/guides/index.html'), notBuilt([3, 4], 'guides/index.html')],
  [
    'no page for one guide',
    without('dist/guides/loops/index.html'),
    notBuilt([6], 'guides/loops/index.html'),
  ],
  ['no build at all', without('dist'), unchecked([1, 2, 3, 4, 6], 'dist')],
];

/** The report's lines per item, its item line first. */
function blocks(lines: readonly string[]): string[][] {
  const found: string[][] = [];
  for (const line of lines.slice(0, lines.indexOf('By hand (these never fail the check)'))) {
    if (/^(?:PASS|FAIL) {3}\d\. /.test(line)) {
      found.push([line]);
    } else {
      found.at(-1)?.push(line);
    }
  }
  return found;
}

describe('a broken input fails only the items that need it', () => {
  it.each(cases)('%s', async (_name, breakInput, expected) => {
    await breakInput();
    const { deps, lines, errors } = runDeps(root);
    expect(await main([], deps)).toBe(1);
    expect(errors).toEqual([]);

    const items = blocks(lines);
    expect(items).toHaveLength(8);
    const failed = items.flatMap(([first], index) =>
      first?.startsWith('FAIL') === true ? [index + 1] : [],
    );
    expect(failed).toEqual(Object.keys(expected).map(Number));
    for (const [item, line] of Object.entries(expected)) {
      const text = items[Number(item) - 1]?.join('\n') ?? '';
      expect(text).toMatch(new RegExp(line.replace(/[;']/g, '.')));
    }

    // The by-hand list and the summary always print.
    expect(lines).toContain('Before announcing');
    expect(lines.at(-1)).toMatch(
      new RegExp(`^Launch check: ${8 - failed.length} of 8 automatic items pass; \\d+ by-hand`),
    );
  });
});

it('without brand data the fixed by-hand lines still print', async () => {
  await without('src/data/brand.yaml')();
  const { deps, lines } = runDeps(root);
  await main([], deps);
  expect(lines.some((line) => line.startsWith('  LinkedIn sections could not be listed: '))).toBe(
    true,
  );
  expect(lines).toContain('  [ ] Photo');
});

// Last on purpose: it also proves that every case above was undone.
it('a missing LinkedIn snapshot is normal: the complete fixture has none and passes', async () => {
  expect(existsSync(join(root, 'out/linkedin-published.json'))).toBe(false);
  const { deps } = runDeps(root);
  expect(await main([], deps)).toBe(0);
});
