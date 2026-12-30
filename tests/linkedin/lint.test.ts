import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

// Lints snippets as if they were files in the U8 folders, so the fences
// (u8 NFR5.25 to NFR5.27, NFR10.24, TS-U8-4) cannot silently stop working.
const eslint = new ESLint({ cwd: process.cwd() });
const TEXT = 'src/lib/text/x.ts';
const LIBRARY = 'src/lib/linkedin/x.ts';
const SCRIPT = 'scripts/linkedin/x.ts';
const FENCES = ['no-restricted-imports', 'no-restricted-globals', 'no-restricted-syntax'];
const TIMEOUT = 30_000;

async function fenceHits(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? [])
    .filter((message) => message.ruleId !== null && FENCES.includes(message.ruleId))
    .map((message) => message.ruleId ?? '');
}

function importOf(path: string, name = 'x'): string {
  return `import * as ${name} from '${path}';\nexport const y = ${name};`;
}

const PURE_REPORTS: [string, string][] = [
  ['fetch', "export const x = fetch('https://example.test/');"],
  ['process.env', 'export const x = process.env.HOME;'],
  ['Date.now()', 'export const x = Date.now();'],
  ['performance.now()', 'export const x = performance.now();'],
  ['globalThis', 'export const x = globalThis;'],
  ['Bun', 'export const x = Bun.version;'],
  ['import.meta.env', 'export const x = import.meta.env;'],
  ["import('x')", "export const x = import('x');"],
  ['node:fs', importOf('node:fs')],
];

describe('lint: src/lib/text is pure', () => {
  it.each([
    ...PURE_REPORTS,
    ['../brand/load.ts', importOf('../brand/load.ts')],
    ['../writing/order.ts', importOf('../writing/order.ts')],
    ['../github/markdown.ts', importOf('../github/markdown.ts')],
  ])(
    'reports %s',
    async (_name, code) => {
      expect((await fenceHits(code, TEXT)).length).toBeGreaterThan(0);
    },
    TIMEOUT,
  );

  it.each([
    ['../brand/schema.ts', importOf('../brand/schema.ts')],
    ['./other.ts', importOf('./other.ts')],
  ])(
    'allows %s',
    async (_name, code) => {
      expect(await fenceHits(code, TEXT)).toEqual([]);
    },
    TIMEOUT,
  );
});

describe('lint: src/lib/linkedin is pure', () => {
  it.each([
    ...PURE_REPORTS,
    ['WebSocket', "export const x = new WebSocket('wss://example.test/');"],
    ['XMLHttpRequest', 'export const x = new XMLHttpRequest();'],
    ['Bun.env', 'export const x = Bun.env;'],
    ['new Date()', 'export const x = new Date();'],
    ['globalThis.fetch', 'export const x = globalThis.fetch;'],
    ['node:https', importOf('node:https')],
    ['../github/markdown.ts', importOf('../github/markdown.ts')],
    ['../../scripts/github/api.ts', importOf('../../scripts/github/api.ts')],
    ['../site/copy.ts', importOf('../site/copy.ts')],
    ['../receipts/load.ts', importOf('../receipts/load.ts')],
    [
      'a value import of ../brand/load.ts',
      "import { loadBrandData } from '../brand/load.ts';\nexport const x = loadBrandData;",
    ],
    [
      'a value import of ../writing/load.ts',
      "import { loadWriting } from '../writing/load.ts';\nexport const x = loadWriting;",
    ],
  ])(
    'reports %s',
    async (_name, code) => {
      expect((await fenceHits(code, LIBRARY)).length).toBeGreaterThan(0);
    },
    TIMEOUT,
  );

  it.each([
    ['../text/markdown.ts', importOf('../text/markdown.ts')],
    ['../writing/order.ts', importOf('../writing/order.ts')],
    ['../writing/paths.ts', importOf('../writing/paths.ts')],
    ['../brand/drafts.ts', importOf('../brand/drafts.ts')],
    ['../brand/schema.ts', importOf('../brand/schema.ts')],
    [
      'import type of ../brand/load.ts',
      "import type { LoadedBrandData } from '../brand/load.ts';\nexport type X = LoadedBrandData;",
    ],
    [
      'import type of ../writing/load.ts',
      "import type { LoadedWriting } from '../writing/load.ts';\nexport type X = LoadedWriting;",
    ],
    ['Date as a type only', 'export function f(d: Date): Date {\n  return d;\n}'],
  ])(
    'allows %s',
    async (_name, code) => {
      expect(await fenceHits(code, LIBRARY)).toEqual([]);
    },
    TIMEOUT,
  );
});

describe('lint: scripts/linkedin has no network, environment or GitHub code', () => {
  it.each([
    ['fetch', "export const x = fetch('https://example.test/');"],
    ['WebSocket', "export const x = new WebSocket('wss://example.test/');"],
    ['XMLHttpRequest', 'export const x = new XMLHttpRequest();'],
    ['Bun.file', "export const x = Bun.file('a');"],
    ['process.env.HOME', 'export const x = process.env.HOME;'],
    ["process['env']", "export const x = process['env'];"],
    ['const { env } = process', 'const { env } = process;\nexport const x = env;'],
    ['({ env } = process)', 'let env;\n({ env } = process);\nexport const x = env;'],
    ['import.meta.env', 'export const x = import.meta.env;'],
    ['node:http', importOf('node:http')],
    ['node:https', importOf('node:https')],
    ['node:net', importOf('node:net')],
    ['undici', importOf('undici')],
    ['child_process', importOf('child_process')],
    ['node:child_process', importOf('node:child_process')],
    ['node:fs', importOf('node:fs')],
    ['../github/api.ts', importOf('../github/api.ts')],
    ['../receipts/run.ts', importOf('../receipts/run.ts')],
    ['../../src/lib/github/markdown.ts', importOf('../../src/lib/github/markdown.ts')],
    ['../../src/lib/site/copy.ts', importOf('../../src/lib/site/copy.ts')],
    ['../../src/lib/receipts/load.ts', importOf('../../src/lib/receipts/load.ts')],
  ])(
    'reports %s',
    async (_name, code) => {
      expect((await fenceHits(code, SCRIPT)).length).toBeGreaterThan(0);
    },
    TIMEOUT,
  );

  it.each([
    ['node:fs/promises', importOf('node:fs/promises')],
    ['node:path', importOf('node:path')],
    ['../../src/lib/linkedin/render.ts', importOf('../../src/lib/linkedin/render.ts')],
    ['../../src/lib/brand/load.ts', importOf('../../src/lib/brand/load.ts')],
    ['../../src/lib/writing/load.ts', importOf('../../src/lib/writing/load.ts')],
    ['./files.ts', importOf('./files.ts')],
    ['process.argv', 'export const x = process.argv.slice(2);'],
    ['import.meta.main', 'export const x = import.meta.main;'],
  ])(
    'allows %s',
    async (_name, code) => {
      expect(await fenceHits(code, SCRIPT)).toEqual([]);
    },
    TIMEOUT,
  );
});

describe('lint: one no-restricted-imports per file holds paths and patterns', () => {
  const options = async (file: string) => {
    const config = (await eslint.calculateConfigForFile(file)) as unknown as {
      rules: Record<string, [unknown, { paths?: unknown[]; patterns?: unknown[] }]>;
    };
    return config.rules['no-restricted-imports']?.[1];
  };

  it(
    'shows the merged option for one file per U8 folder, and U7 unchanged',
    async () => {
      expect((await options('src/lib/text/markdown.ts'))?.patterns).toHaveLength(1);
      expect((await options('src/lib/linkedin/render.ts'))?.patterns).toHaveLength(2);
      const script = await options('scripts/linkedin/render.ts');
      expect(script?.patterns).toHaveLength(1);
      expect(script?.paths?.length).toBeGreaterThan(0);
      expect((await options('src/lib/github/readme.ts'))?.patterns).toHaveLength(2);
    },
    TIMEOUT,
  );
});
