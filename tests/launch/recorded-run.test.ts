import { isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { main } from '../../scripts/launch/run.ts';
import { writeShownNumbers } from '../../src/integrations/shown-numbers.ts';
import { DEFAULT_LOCATION } from '../../src/lib/receipts/facts/index.ts';
import { loadTerms } from '../../src/lib/writing/terms.ts';
import { buildFixture, COMMIT, FIXTURES, removeFixtures, runDeps } from './fixture.ts';

/**
 * The recorded run (u9 BR1.7; NFR8.10, NFR11.20): every file call that launch
 * and the loaders it reuses make, watched through Node's own file modules. It
 * has a file of its own, because the mocks apply to all of it.
 */

interface Call {
  name: string;
  args: unknown[];
}

const log = vi.hoisted(() => ({ on: false, calls: [] as { name: string; args: unknown[] }[] }));

const record = vi.hoisted(() => (actual: Record<string, unknown>) => {
  type Any = (...args: unknown[]) => unknown;
  const wrapAll = (module: Record<string, unknown>): Record<string, unknown> => {
    const copy: Record<string, unknown> = {};
    for (const [name, member] of Object.entries(module)) {
      // Classes such as Stats start with a capital and pass through.
      if (typeof member === 'function' && /^[a-z]/.test(name)) {
        const real = member as Any;
        const wrapped = function (this: unknown, ...args: unknown[]): unknown {
          if (log.on) {
            log.calls.push({ name, args });
          }
          return real.apply(this, args);
        };
        copy[name] = Object.assign(wrapped, member);
      } else if (name === 'promises') {
        copy[name] = wrapAll(member as Record<string, unknown>);
      } else if (name !== 'default') {
        copy[name] = member;
      }
    }
    return copy;
  };
  const wrapped = wrapAll(actual);
  return { ...wrapped, default: wrapped };
});

vi.mock('node:fs', async (original) => record(await original()));
vi.mock('node:fs/promises', async (original) => record(await original()));

const READING = new Set([
  'readFile',
  'readFileSync',
  'readdir',
  'readdirSync',
  'stat',
  'statSync',
  'lstat',
  'lstatSync',
  'existsSync',
  'access',
]);
/** The photo is an asset of the repository, not of the data under check (TS-U9-8). */
const PHOTO = 'src/assets/photo.webp';

/** What `run` did to files. */
async function recorded(run: () => Promise<unknown>): Promise<Call[]> {
  log.calls.length = 0;
  log.on = true;
  try {
    await run();
  } finally {
    log.on = false;
  }
  return [...log.calls];
}

/** The call's path, made absolute; every function here takes its path first. */
function pathOf({ args }: Call): string {
  const [path] = args;
  if (path instanceof URL) {
    return fileURLToPath(path);
  }
  return resolve(Buffer.isBuffer(path) ? path.toString('utf8') : String(path));
}

const notReading = (calls: readonly Call[]) =>
  calls.map((call) => call.name).filter((name) => !READING.has(name));

/** The calls on a path outside `root`; one look for the photo is allowed. */
function outside(calls: readonly Call[], root: string): string[] {
  let photos = 0;
  return calls
    .filter((call) => {
      const path = relative(root, pathOf(call));
      return path.startsWith('..') || isAbsolute(path);
    })
    .filter((call) => {
      const isPhoto = call.name === 'existsSync' && pathOf(call) === resolve(PHOTO);
      photos += isPhoto ? 1 : 0;
      return !isPhoto || photos > 1;
    })
    .map((call) => `${call.name} ${pathOf(call)}`);
}

let root: string;

beforeAll(async () => {
  root = (await buildFixture('recorded')).root;
});
afterAll(removeFixtures);

describe('one whole run', () => {
  let calls: Call[];
  let code: number;

  beforeAll(async () => {
    const { deps } = runDeps(root);
    calls = await recorded(async () => {
      code = await main([], deps);
    });
  });

  it('passes, so every part of launch ran', () => {
    expect(code).toBe(0);
  });

  it('only reads', () => {
    expect(notReading(calls)).toEqual([]);
  });

  it('stays inside the repository', () => {
    expect(outside(calls, root)).toEqual([]);
  });

  it.each([
    'src/data/brand.yaml',
    'src/content/guides/loops.md',
    'src/data/aidlc-terms.yaml',
    'src/data/receipts.json',
    `${DEFAULT_LOCATION.recordPath}/aidlc-state.md`,
    'dist/work/index.html',
    '.astro/shown-numbers.json',
    'out/github/README.md',
  ])('was seen reading %s', (path) => {
    const read = calls.filter((call) => /^readFile/.test(call.name)).map(pathOf);
    expect(read).toContain(join(root, path));
  });
});

describe('what the recorder must catch', () => {
  it('a real loader on a path outside the root', async () => {
    const path = `${FIXTURES}/complete/aidlc-terms.yaml`;
    const calls = await recorded(() => loadTerms(path));
    expect(notReading(calls)).toEqual([]);
    expect(outside(calls, root)).toEqual([`readFile ${resolve(path)}`]);
  });

  it('a real write', async () => {
    const calls = await recorded(() =>
      writeShownNumbers(join(root, 'written/shown-numbers.json'), {
        builtAt: '2026-12-28T12:00:00.000Z',
        commit: COMMIT,
        numbers: [],
        unresolved: [],
      }),
    );
    expect(notReading(calls)).toEqual(['mkdir', 'writeFile', 'rename']);
  });

  it('a second look for the photo', () => {
    const look: Call = { name: 'existsSync', args: [PHOTO] };
    expect(outside([look], root)).toEqual([]);
    expect(outside([look, look], root)).toHaveLength(1);
  });
});
