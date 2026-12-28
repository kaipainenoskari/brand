import { mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  checkCollected,
  shownNumbers,
  unresolvedWarnings,
  writeShownNumbers,
  type WriteFs,
} from '../../src/integrations/shown-numbers.ts';
import type { ShownNumber } from '../../src/lib/receipts/proof.ts';
import { assembleSiteData } from '../../src/lib/site/assemble.ts';
import { collected, resetCollector, setProofContext, shown } from '../../src/lib/site/shown.ts';
import type { SiteData } from '../../src/lib/site/types.ts';
import { fixtureInput } from './fixture.ts';

let dir: string;
let data: SiteData;

const realFs: WriteFs = { mkdir, writeFile, rename, rm };

function number(page: string, key: string): ShownNumber {
  return { page, key, value: 1, href: 'x' };
}

/** Calls one hook with only the arguments the integration reads. */
async function callHook(
  integration: ReturnType<typeof shownNumbers>,
  hook: 'astro:config:done' | 'astro:build:start' | 'astro:build:done',
  args: object,
): Promise<void> {
  const fn = integration.hooks[hook] as unknown as (options: object) => unknown;
  await fn(args);
}

beforeAll(async () => {
  await mkdir('tests/.tmp', { recursive: true });
  dir = relative(process.cwd(), await mkdtemp(join('tests/.tmp', 'shown-')));
  data = assembleSiteData(await fixtureInput()).data;
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

beforeEach(() => {
  resetCollector();
  setProofContext({ exported: data.exported, commit: data.commit, claims: data.brand.data.claims });
});

describe('writeShownNumbers', () => {
  it('writes the numbers sorted by page then key', async () => {
    const path = join(dir, 'sorted', 'shown-numbers.json');
    await writeShownNumbers(path, {
      builtAt: '2026-12-18T00:00:00.000Z',
      commit: data.commit,
      numbers: [number('/work', 'b'), number('/', 'z'), number('/work', 'a')],
      unresolved: [],
    });
    const written = JSON.parse(await readFile(path, 'utf8')) as {
      numbers: ShownNumber[];
      commit: string;
    };
    expect(written.commit).toBe(data.commit);
    expect(written.numbers.map((item) => `${item.page} ${item.key}`)).toEqual([
      '/ z',
      '/work a',
      '/work b',
    ]);
    expect(await readdir(join(dir, 'sorted'))).toEqual(['shown-numbers.json']);
  });

  it('throws naming the path when the write fails', async () => {
    const path = join(dir, 'write-fails.json');
    const fs: WriteFs = {
      ...realFs,
      writeFile: () => Promise.reject(new Error('disk full')),
    };
    await expect(
      writeShownNumbers(path, { builtAt: '', commit: '', numbers: [], unresolved: [] }, fs),
    ).rejects.toThrow(`shown numbers: cannot write ${path}: Error: disk full`);
  });

  it('leaves no half file when the rename fails', async () => {
    const folder = join(dir, 'rename-fails');
    const fs: WriteFs = { ...realFs, rename: () => Promise.reject(new Error('locked')) };
    await expect(
      writeShownNumbers(
        join(folder, 'shown-numbers.json'),
        { builtAt: '', commit: '', numbers: [], unresolved: [] },
        fs,
      ),
    ).rejects.toThrow(/locked/);
    expect(await readdir(folder)).toEqual([]);
  });
});

describe('checkCollected', () => {
  it('passes numbers drawn by shown()', () => {
    shown('/work', { kind: 'loopTotals', name: 'checks' }, 'Checks');
    shown('/', { kind: 'receipt', key: 'decisions' }, 'Decisions');
    expect(checkCollected(collected())).toEqual([]);
  });

  it('warns on a wrong value and on an unresolved entry', () => {
    const drawn = shown('/work', { kind: 'loopTotals', name: 'checks' }, 'Checks')!;
    drawn.value = 99;
    shown('/work', { kind: 'step', stepKey: 'gone#1', measure: 'decisions' }, 'Decisions');
    expect(checkCollected(collected()).map((warning) => warning.message)).toEqual([
      'page /work: loopTotals.checks shows 99 but the export has 6',
      'page /work: step:gone#1.decisions is not in the export',
    ]);
  });

  it('names the reason when a number could not be drawn for another reason', () => {
    resetCollector();
    shown('/', { kind: 'receipt', key: 'reviews' }, 'Reviews');
    expect(checkCollected(collected()).map((warning) => warning.message)).toEqual([
      'page /: reviews was not drawn: no proof context was set',
    ]);
  });
});

describe('unresolvedWarnings', () => {
  it('gives both message forms, in the order given', () => {
    const entry = {
      page: '/work',
      key: 'reviews',
      label: 'Reviews',
      source: { kind: 'receipt', key: 'reviews' },
    } as const;
    expect(
      unresolvedWarnings([
        { ...entry, reason: 'no proof context was set' },
        { ...entry, page: '/', reason: 'not in the export' },
      ]),
    ).toEqual([
      {
        code: 'untraceable-number',
        page: '/work',
        subject: 'reviews',
        message: 'page /work: reviews was not drawn: no proof context was set',
      },
      {
        code: 'untraceable-number',
        page: '/',
        subject: 'reviews',
        message: 'page /: reviews is not in the export',
      },
    ]);
    expect(unresolvedWarnings([])).toEqual([]);
  });
});

describe('the integration hooks', () => {
  it('resets the collector on build:start', async () => {
    shown('/', { kind: 'receipt', key: 'reviews' }, 'Reviews');
    await callHook(shownNumbers(), 'astro:build:start', {});
    expect(collected().numbers).toEqual([]);
    expect(collected().context).toBeNull();
  });

  it('writes under the configured root, not process.cwd(), and prints each warning', async () => {
    const root = resolve(dir, 'project');
    const printed: string[] = [];
    const integration = shownNumbers({
      print: (line) => printed.push(line),
      now: () => new Date(0),
    });
    await callHook(integration, 'astro:config:done', {
      config: { root: pathToFileURL(`${root}/`) },
    });
    shown('/work', { kind: 'step', stepKey: 'gone#1', measure: 'decisions' }, 'Decisions');
    shown('/', { kind: 'receipt', key: 'decisions' }, 'Decisions');
    await callHook(integration, 'astro:build:done', {});
    expect(printed).toEqual([
      'receipts: untraceable-number: page /work: step:gone#1.decisions is not in the export',
    ]);
    const written = JSON.parse(
      await readFile(join(root, '.astro', 'shown-numbers.json'), 'utf8'),
    ) as {
      builtAt: string;
      numbers: ShownNumber[];
    };
    expect(written.builtAt).toBe('1970-01-01T00:00:00.000Z');
    expect(written.numbers.map((item) => item.key)).toEqual(['decisions']);
  });

  /** Runs a whole build round in its own folder and returns the printed lines and the file. */
  async function buildIn(folder: string, draw: () => void) {
    const root = resolve(dir, folder);
    const printed: string[] = [];
    const integration = shownNumbers({ print: (line) => printed.push(line) });
    await callHook(integration, 'astro:config:done', {
      config: { root: pathToFileURL(`${root}/`) },
    });
    draw();
    await callHook(integration, 'astro:build:done', {});
    const text = await readFile(join(root, '.astro', 'shown-numbers.json'), 'utf8');
    return { printed, file: JSON.parse(text) as Record<string, unknown> };
  }

  it('writes a number it could not draw with all its fields (u9 BR6.1)', async () => {
    const { file } = await buildIn('undrawn', () => {
      shown('/work', { kind: 'step', stepKey: 'gone#1', measure: 'decisions' }, 'Decisions');
    });
    expect(Object.keys(file)).toEqual(['builtAt', 'commit', 'numbers', 'unresolved']);
    expect(file.unresolved).toEqual([
      {
        page: '/work',
        key: 'step:gone#1.decisions',
        label: 'Decisions',
        source: { kind: 'step', stepKey: 'gone#1', measure: 'decisions' },
        reason: 'not in the export',
      },
    ]);
  });

  it('prints undrawn numbers as recorded and writes them sorted', async () => {
    const { printed, file } = await buildIn('two-undrawn', () => {
      shown('/work', { kind: 'step', stepKey: 'gone#1', measure: 'decisions' }, 'Decisions');
      shown('/', { kind: 'step', stepKey: 'gone#2', measure: 'reviews' }, 'Reviews');
    });
    expect(printed).toEqual([
      'receipts: untraceable-number: page /work: step:gone#1.decisions is not in the export',
      'receipts: untraceable-number: page /: step:gone#2.reviews is not in the export',
    ]);
    expect((file.unresolved as { page: string }[]).map((entry) => entry.page)).toEqual([
      '/',
      '/work',
    ]);
  });

  it('writes an empty list when every number was drawn', async () => {
    const { file } = await buildIn('all-drawn', () => {
      shown('/', { kind: 'receipt', key: 'decisions' }, 'Decisions');
    });
    expect(file.unresolved).toEqual([]);
  });

  it('refuses build:done before config:done', async () => {
    await expect(callHook(shownNumbers(), 'astro:build:done', {})).rejects.toThrow(
      /project root is unknown/,
    );
  });
});
