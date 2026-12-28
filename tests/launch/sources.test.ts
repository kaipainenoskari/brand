import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createSources,
  defaultPaths,
  diskReads,
  SHOWN_FILE,
  type ReadPort,
} from '../../scripts/launch/sources.ts';
import { SHOWN_NUMBERS_FILE } from '../../src/integrations/shown-numbers.ts';
import { errorText } from '../../src/lib/launch/text.ts';
import type { LaunchInputs, Loaded } from '../../src/lib/launch/types.ts';
import { DEFAULT_LOCATION } from '../../src/lib/receipts/facts/index.ts';
import {
  buildFixture,
  BUILT_AT,
  COMMIT,
  put,
  removeFixtures,
  rewrite,
  STARTED_AT,
  value,
} from './fixture.ts';

/** Every input once, as a value or an error (u9 BR1.3; NFR10.41, NFR10.42). */

const INPUTS = [
  'brand',
  'writing',
  'terms',
  'guideStarts',
  'exported',
  'shown',
  'pages',
  'readme',
  'fields',
  'snapshot',
  'leftovers',
] as const;

const load = (root: string, reads?: ReadPort) =>
  createSources(defaultPaths(root), reads).load(STARTED_AT);

function messageOf(input: Loaded<unknown>): string {
  if (input.ok) {
    throw new Error('the input loaded');
  }
  return errorText(input.error);
}

let root: string;
let inputs: LaunchInputs;

beforeAll(async () => {
  root = (await buildFixture('sources')).root;
  inputs = await load(root);
});
afterAll(removeFixtures);

describe('the complete fixture', () => {
  it('loads every input', () => {
    expect(INPUTS.filter((name) => !inputs[name].ok)).toEqual([]);
    expect(inputs.staleness).toEqual({ kind: 'current' });
    expect(inputs.startedAtMs).toBe(STARTED_AT);
  });

  it('gives the build time in milliseconds and the committed fields', () => {
    expect(value(inputs.shown).builtAtMs).toBe(BUILT_AT);
    expect(value(inputs.shown).commit).toBe(COMMIT);
    expect(value(inputs.fields)).toEqual({
      name: 'Example Person',
      bio: 'Software engineer who ships whole things & shows the work.',
      website: 'https://example.test/',
    });
  });

  it('names the writing from the root, with the line each guide body starts on', () => {
    const { guides, notes } = value(inputs.writing);
    expect([...guides, ...notes].map((piece) => piece.file)).toEqual([
      'src/content/guides/agent-graphs.md',
      'src/content/guides/loops.md',
      'src/content/notes/code-review.md',
      'src/content/notes/lint-rules.md',
      'src/content/notes/workflows-tried.md',
    ]);
    expect([...value(inputs.guideStarts)]).toEqual([
      ['src/content/guides/agent-graphs.md', 11],
      ['src/content/guides/loops.md', 11],
    ]);
  });

  it('has no snapshot and no leftover file, which is normal', () => {
    expect(value(inputs.snapshot)).toEqual({ kind: 'absent' });
    expect(value(inputs.leftovers)).toEqual([]);
  });
});

it('reads the file that the build writes', () => {
  expect(SHOWN_FILE).toBe(SHOWN_NUMBERS_FILE);
});

describe('staleness', () => {
  const taken = (at: string) => createSources(defaultPaths(at)).staleness();

  it('is stale when the record changed after the export', async () => {
    const built = await buildFixture('sources-stale');
    await rewrite(
      built.root,
      `${DEFAULT_LOCATION.recordPath}/aidlc-state.md`,
      (text) => `${text}\nOne more line.\n`,
    );
    expect(await taken(built.root)).toEqual({ kind: 'stale' });
  });

  it('is audit-missing without the audit folder', async () => {
    const built = await buildFixture('sources-audit');
    await rm(join(built.root, DEFAULT_LOCATION.recordPath, 'audit'), { recursive: true });
    expect(await taken(built.root)).toEqual({ kind: 'audit-missing' });
  });

  it('is an error for a malformed record file, and load keeps it', async () => {
    const built = await buildFixture('sources-record');
    await rewrite(
      built.root,
      `${DEFAULT_LOCATION.recordPath}/construction/u1-demo/functional-design/reviews/review-01.md`,
      (text) => text.replace('**Verdict:** READY', '**Verdict:** PERHAPS'),
    );
    const sources = createSources(defaultPaths(built.root));
    const staleness = await sources.staleness();
    expect(staleness.kind).toBe('error');
    expect((await sources.load(STARTED_AT)).staleness).toBe(staleness);
  });

  it('is an error for an export that does not load', async () => {
    const built = await buildFixture('sources-export');
    await rm(join(built.root, 'src/data/receipts.json'));
    expect((await taken(built.root)).kind).toBe('error');
  });
});

describe('a broken file', () => {
  it('is an error that names the snapshot and the reason', async () => {
    const built = await buildFixture('sources-snapshot');
    await put(built.root, 'out/linkedin-published.json', '{"version":2}');
    const { snapshot } = await load(built.root);
    expect(messageOf(snapshot)).toMatch(/^out\/linkedin-published\.json: .*version/);
  });

  it('is an error for fields.json with a number', async () => {
    const built = await buildFixture('sources-fields');
    await put(built.root, 'out/github/fields.json', '{"name":1,"bio":"b","website":"w"}');
    const { fields } = await load(built.root);
    expect(messageOf(fields)).toBe('out/github/fields.json: name, bio and website must be text');
  });

  it.each([
    ['no JSON', 'nope'],
    ['a list', '[]'],
    ['no unresolved list', '{"builtAt":"2026-12-28T12:00:00Z","commit":"a","numbers":[]}'],
    ['no commit', '{"builtAt":"2026-12-28T12:00:00Z","numbers":[],"unresolved":[]}'],
    ['an unreadable time', '{"builtAt":"soon","commit":"a","numbers":[],"unresolved":[]}'],
    [
      'an unresolved entry without a reason',
      '{"builtAt":"2026-12-28T12:00:00Z","commit":"a","numbers":[],"unresolved":[{"page":"/","key":"k"}]}',
    ],
    [
      'a number whose value is text',
      '{"builtAt":"2026-12-28T12:00:00Z","commit":"a","numbers":[{"page":"/","key":"k","href":"h","value":"1"}],"unresolved":[]}',
    ],
  ])('is an error for shown numbers with %s', async (_name, text) => {
    const reads = diskReads();
    const { shown } = await load(root, {
      ...reads,
      read: (path) =>
        path.endsWith('shown-numbers.json') ? Promise.resolve(text) : reads.read(path),
    });
    expect(messageOf(shown)).toContain('.astro/shown-numbers.json');
  });

  it('keeps every stored writing path and error free of the fixture folder', async () => {
    const built = await buildFixture('sources-writing');
    await rewrite(built.root, 'src/content/notes/code-review.md', (text) =>
      text.replace("date: '2026-11-05'", 'date: soon'),
    );
    const broken = await load(built.root);
    const texts = [
      ...value(inputs.writing).guides.map((piece) => piece.file),
      ...value(inputs.writing).notes.map((piece) => piece.file),
      ...value(inputs.guideStarts).keys(),
      messageOf(broken.writing),
      messageOf(broken.guideStarts),
    ];
    expect(texts.at(-1)).toContain('src/content/notes/code-review.md');
    expect(texts.filter((text) => /tests[\\/]\.tmp/.test(text))).toEqual([]);
  });
});

describe('leftover files', () => {
  it('are named in out/ and out/github/', async () => {
    const built = await buildFixture('sources-leftovers');
    await put(built.root, 'out/.linkedin.md.tmp', 'x');
    await put(built.root, 'out/github/.README.md.tmp', 'x');
    await put(built.root, 'out/notes.tmp', 'x');
    expect(value((await load(built.root)).leftovers)).toEqual([
      'out/.linkedin.md.tmp',
      'out/github/.README.md.tmp',
    ]);
  });

  it('are none without out/', async () => {
    const built = await buildFixture('sources-no-out');
    await rm(join(built.root, 'out'), { recursive: true });
    const loaded = await load(built.root);
    expect(value(loaded.leftovers)).toEqual([]);
    expect(messageOf(loaded.readme)).toContain('Cannot read out/github/README.md');
  });

  it('are an error when the folder cannot be listed', async () => {
    const reads: ReadPort = {
      ...diskReads(),
      list: () => Promise.reject(new Error('EACCES: permission denied')),
    };
    expect(messageOf((await load(root, reads)).leftovers)).toContain('EACCES');
  });
});
