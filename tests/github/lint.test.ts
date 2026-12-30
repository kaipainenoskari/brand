import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

// Lints snippets as if they were files in the U7 folders, so the import and
// global fences (u7 BR7.1, BR1.12, NFR8.7, NFR10.18) cannot silently stop working.
const eslint = new ESLint({ cwd: process.cwd() });
const LIBRARY = 'src/lib/github/x.ts';
const SCRIPT = 'scripts/github/render.ts';
const ADAPTER = 'scripts/github/api.ts';
const FENCES = ['no-restricted-imports', 'no-restricted-globals', 'no-restricted-syntax'];
const TIMEOUT = 30_000;

async function fenceHits(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? [])
    .filter((message) => message.ruleId !== null && FENCES.includes(message.ruleId))
    .map((message) => message.ruleId ?? '');
}

describe('lint: src/lib/github is pure (G1)', () => {
  it.each([
    ['fetch', "export const x = fetch('https://example.test/');"],
    ['process.env', 'export const x = process.env.HOME;'],
    ['Date.now()', 'export const x = Date.now();'],
    ['performance.now()', 'export const x = performance.now();'],
    ['globalThis.fetch', 'export const x = globalThis.fetch;'],
    ['import.meta.env', 'export const x = import.meta.env;'],
    ["import('x')", "export const x = import('x');"],
    ['node:fs', "import { readFile } from 'node:fs';\nexport const x = readFile;"],
    ['node:https', "import { get } from 'node:https';\nexport const x = get;"],
    [
      '../site/copy.ts',
      "import { METHOD_TITLES } from '../site/copy.ts';\nexport const x = METHOD_TITLES;",
    ],
    ['../receipts/load.ts', "import * as r from '../receipts/load.ts';\nexport const x = r;"],
    [
      '../receipts/commit.ts (the entry script works out the commit)',
      "import { resolveBuildCommit } from '../receipts/commit.ts';\nexport const x = resolveBuildCommit;",
    ],
    [
      'a type import of ../receipts/commit.ts',
      "import type { BuildEnv } from '../receipts/commit.ts';\nexport type X = BuildEnv;",
    ],
    [
      'a value import of ../brand/load.ts',
      "import { loadBrandData } from '../brand/load.ts';\nexport const x = loadBrandData;",
    ],
  ])(
    'reports %s',
    async (_name, code) => {
      expect((await fenceHits(code, LIBRARY)).length).toBeGreaterThan(0);
    },
    TIMEOUT,
  );

  it.each([
    [
      'import type of ../brand/load.ts',
      "import type { LoadedBrandData } from '../brand/load.ts';\nexport type X = LoadedBrandData;",
    ],
    [
      '../writing/order.ts',
      "import { latest } from '../writing/order.ts';\nexport const x = latest;",
    ],
    [
      '../brand/drafts.ts',
      "import { findDrafts } from '../brand/drafts.ts';\nexport const x = findDrafts;",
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

describe('lint: the profile scripts (S1, S2, S3)', () => {
  it(
    'reports fetch and node:http in render.ts, and allows node:fs/promises',
    async () => {
      expect(await fenceHits("export const x = fetch('https://example.test/');", SCRIPT)).toEqual([
        'no-restricted-globals',
      ]);
      expect(
        await fenceHits("import { get } from 'node:http';\nexport const x = get;", SCRIPT),
      ).toEqual(['no-restricted-imports']);
      expect(
        await fenceHits(
          "import { readFile } from 'node:fs/promises';\nexport const x = readFile;",
          SCRIPT,
        ),
      ).toEqual([]);
    },
    TIMEOUT,
  );

  it(
    'allows fetch in api.ts and reports WebSocket, node:https and the site library there',
    async () => {
      expect(await fenceHits("export const x = fetch('https://example.test/');", ADAPTER)).toEqual(
        [],
      );
      expect(
        await fenceHits("export const x = new WebSocket('wss://example.test/');", ADAPTER),
      ).toEqual(['no-restricted-globals']);
      expect(
        await fenceHits("import { get } from 'node:https';\nexport const x = get;", ADAPTER),
      ).toEqual(['no-restricted-imports']);
      expect(
        await fenceHits(
          "import { METHOD_TITLES } from '../../src/lib/site/copy.ts';\nexport const x = METHOD_TITLES;",
          ADAPTER,
        ),
      ).toEqual(['no-restricted-imports']);
    },
    TIMEOUT,
  );

  it(
    'reports a receipts import other than commit.ts in the scripts',
    async () => {
      expect(
        await fenceHits(
          "import * as r from '../../src/lib/receipts/load.ts';\nexport const x = r;",
          SCRIPT,
        ),
      ).toEqual(['no-restricted-imports']);
      expect(
        await fenceHits(
          "import { resolveBuildCommit } from '../../src/lib/receipts/commit.ts';\nexport const x = resolveBuildCommit;",
          SCRIPT,
        ),
      ).toEqual([]);
    },
    TIMEOUT,
  );
});

describe('lint: one no-restricted-imports per file holds paths and patterns', () => {
  it(
    'shows the merged option for one file per folder',
    async () => {
      const options = async (file: string) => {
        const config = (await eslint.calculateConfigForFile(file)) as unknown as {
          rules: Record<string, [unknown, { paths?: unknown[]; patterns?: unknown[] }]>;
        };
        return config.rules['no-restricted-imports']?.[1];
      };
      const library = await options('src/lib/github/readme.ts');
      expect(library?.patterns).toHaveLength(2);
      for (const file of [SCRIPT, ADAPTER]) {
        const script = await options(file);
        expect(script?.paths?.length).toBeGreaterThan(0);
        expect(script?.patterns).toHaveLength(2);
      }
    },
    TIMEOUT,
  );
});
