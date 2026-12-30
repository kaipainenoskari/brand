import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Four rules that lint can't hold, read from the source (NFR5.29, NFR5.30,
 * NFR10.48, placement rule 4): no test starts the real check or launch, launch
 * names no token, no U9 test replaces the throwing `fetch`, and nothing else
 * in the project imports launch.
 */

const SELF = 'tests/launch/source-scan.test.ts';
const MAY_START = 'tests/launch/check-process.test.ts';

function filesIn(folder: string): string[] {
  return (readdirSync(folder, { recursive: true }) as string[])
    .map((name) => `${folder}/${name.replace(/\\/g, '/')}`)
    .filter((path) => /\.(?:ts|astro)$/.test(path));
}

const read = (path: string) => readFileSync(path, 'utf8');
const tests = filesIn('tests/launch').filter((path) => path !== SELF);
const launch = [...filesIn('src/lib/launch'), ...filesIn('scripts/launch')];

// The six patterns of logical-components.md, "The scan for a started check".
const IMPORTS_STARTER = /^import\b[^;]*?['"](?:node:)?child_process['"]/m;
const EVERYWHERE: readonly RegExp[] = [
  /\b(?:import|require|importActual)(?:<[^>]*>)?\(\s*['"](?:node:)?child_process['"]/,
  /^import\s+(?!type\b)(?:\w+|\*\s*as\s+\w+)[^;{]*from\s+['"](?:node:)?child_process['"]/m,
  /(?<![.\w])(?:realSpawn|spawn(?:Sync)?|exec(?:File)?(?:Sync)?|fork)\s*\([^;]*?\b(?:check|launch)\b/,
  /\bcheckProcess\(\s*(?:\)|\{(?![^}]*\bspawn\b)[^}]*\})/,
  /\bdefaultDeps\(|\bmain\(\s*(?:\[[^\]]*\]\s*,?\s*)?\)/,
];

function startsCheck(path: string, source: string): boolean {
  return (
    (path !== MAY_START && IMPORTS_STARTER.test(source)) ||
    EVERYWHERE.some((pattern) => pattern.test(source))
  );
}

const namesToken = (source: string) => source.includes('_TOKEN');
const stubsGlobal = (source: string) => source.includes('stubGlobal');
/** Any import, export or dynamic import whose path goes through `lib/launch`, or into it from beside. */
const importsLaunch = (source: string) =>
  /(?:\bfrom\s*|\bimport\s*\(?\s*)['"][^'"]*(?:\blib\/launch|\/launch)\//.test(source);

describe('no test starts the real check or the real launch (NFR10.48)', () => {
  it('in any file of tests/launch', () => {
    expect(tests).toEqual(expect.arrayContaining([MAY_START, 'tests/launch/items/index.test.ts']));
    expect(tests.filter((path) => startsCheck(path, read(path)))).toEqual([]);
  });

  it.each([
    "import { spawn } from 'node:child_process';",
    "import { execSync } from 'child_process';",
    "import type { ChildProcess } from 'node:child_process';",
  ])('reports outside the one file that may import it: %s', (source) => {
    expect(startsCheck('tests/launch/other.test.ts', source)).toBe(true);
  });

  it.each([
    "const cp = await import('node:child_process');",
    "const cp = require('child_process');",
    "vi.importActual<object>('node:child_process')",
    "import cp from 'node:child_process';",
    "import * as cp from 'node:child_process';",
    "realSpawn('bun', ['run', 'check'])",
    "spawnSync('bun', ['run', 'launch'])",
    "execSync('bun run check')",
    'checkProcess()',
    "checkProcess({ root: '.' })",
    'defaultDeps()',
    'await main()',
    'await main([])',
    "await main(['--x'],)",
  ])('reports in every file: %s', (source) => {
    expect(startsCheck(MAY_START, source)).toBe(true);
  });

  it.each([
    "import { spawn as realSpawn } from 'node:child_process';",
    "realSpawn(process.execPath, ['-e', 'process.exit(0)'], options)",
    "expect(calls).toEqual([[process.execPath, ['run', 'check'], options]]);",
    "checkProcess({ root: '.', spawn })",
    'await main([], deps)',
    "await main(['--fast'], deps)",
    "'Launch check stopped: bun run check failed.'",
  ])('accepts in the file that may import it: %s', (source) => {
    expect(startsCheck(MAY_START, source)).toBe(false);
  });
});

describe('no secret and no network (NFR5.29, NFR5.30)', () => {
  it('no launch file names a token', () => {
    expect(launch).toContain('scripts/launch/run.ts');
    expect(launch.filter((path) => namesToken(read(path)))).toEqual([]);
  });

  it('no U9 test replaces a global', () => {
    expect(tests.filter((path) => stubsGlobal(read(path)))).toEqual([]);
  });

  it('both are reported in a sample', () => {
    expect(namesToken("const name = 'PROFILE_TOKEN';")).toBe(true);
    expect(namesToken("const name = 'token';")).toBe(false);
    expect(stubsGlobal("vi.stubGlobal('fetch', fake);")).toBe(true);
    expect(stubsGlobal('vi.useFakeTimers();')).toBe(false);
  });
});

describe('nothing but launch imports launch (placement rule 4)', () => {
  const others = [...filesIn('src'), ...filesIn('scripts')].filter(
    (path) => !path.startsWith('src/lib/launch/') && !path.startsWith('scripts/launch/'),
  );

  it('in src/ and scripts/', () => {
    expect(others).toEqual(
      expect.arrayContaining(['src/pages/about.astro', 'scripts/verify/page.ts']),
    );
    expect(others.filter((path) => importsLaunch(read(path)))).toEqual([]);
  });

  it.each([
    "import { clean } from '../../src/lib/launch/text.ts';",
    "import { clean } from '../launch/text.ts';",
    "import type { CheckItem } from '../lib/launch/types.ts';",
    "export * from '../lib/launch/copy.ts';",
    "const text = await import('../lib/launch/text.ts');",
    "import '../launch/run.ts';",
    "import {\n  clean,\n} from '../../lib/launch/text.ts';",
  ])('reports: %s', (source) => {
    expect(importsLaunch(source)).toBe(true);
  });

  it.each([
    "import { render } from '../lib/github/render.ts';",
    '// src/lib/launch/text.ts reads this',
    "const path = 'src/lib/launch/text.ts';",
  ])('accepts: %s', (source) => {
    expect(importsLaunch(source)).toBe(false);
  });
});
