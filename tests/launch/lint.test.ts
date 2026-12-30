import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

// Lints snippets as if they were files in the U9 folders, so the fences
// (u9 NFR5.29 to NFR5.31, NFR10.45, NFR11.20, TS-U9-7) cannot silently stop working.
const eslint = new ESLint({ cwd: process.cwd() });
const LIBRARY = 'src/lib/launch/x.ts';
const ITEM = 'src/lib/launch/items/x.ts';
const SCRIPT = 'scripts/launch/x.ts';
const STARTER = 'scripts/launch/check-process.ts';
const IMPORTS = 'no-restricted-imports';
const GLOBALS = 'no-restricted-globals';
const SYNTAX = 'no-restricted-syntax';
const FENCES = [IMPORTS, GLOBALS, SYNTAX];
const TIMEOUT = 60_000;

const NETWORK = ['http', 'https', 'net', 'tls', 'dns', 'dgram', 'http2', 'undici'];

type Sample = readonly [name: string, code: string];

/** The fence rules a snippet breaks, each once. */
async function fenceHits(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  const hits = (result?.messages ?? [])
    .map((message) => message.ruleId ?? 'parse error')
    .filter((rule) => FENCES.includes(rule) || rule === 'parse error');
  return [...new Set(hits)];
}

/** The names of the samples whose hits are not exactly the wanted ones. */
async function wrong(
  samples: readonly Sample[],
  filePath: string,
  wanted: readonly string[],
): Promise<string[]> {
  const names: string[] = [];
  for (const [name, code] of samples) {
    const hits = await fenceHits(code, filePath);
    if (hits.join() !== wanted.join()) {
      names.push(`${name}: ${hits.join() || 'nothing reported'}`);
    }
  }
  return names;
}

function all(path: string): Sample {
  return [`* from ${path}`, `import * as x from '${path}';\nexport const y = x;`];
}

function named(name: string, path: string): Sample {
  return [`${name} from ${path}`, `import { ${name} } from '${path}';\nexport const y = ${name};`];
}

function typed(name: string, path: string): Sample {
  return [
    `type ${name} from ${path}`,
    `import type { ${name} } from '${path}';\nexport type Y = ${name};`,
  ];
}

const GLOBAL_SAMPLES: Record<string, Sample> = {
  fetch: ['fetch', "export const x = fetch('https://example.test/');"],
  WebSocket: ['WebSocket', "export const x = new WebSocket('wss://example.test/');"],
  XMLHttpRequest: ['XMLHttpRequest', 'export const x = new XMLHttpRequest();'],
  Bun: ['Bun', "export const x = Bun.file('a');"],
  process: ['process', 'export const x = process.cwd();'],
  Date: ['Date', 'export const x = Date.now();'],
  performance: ['performance', 'export const x = performance.now();'],
  globalThis: ['globalThis', 'export const x = globalThis;'],
};

// The files NFR5.31 names, relative to the repository root.
const BANNED_FILES = [
  'scripts/github/api.ts',
  'scripts/github/publish.ts',
  'scripts/linkedin/render.ts',
  'scripts/linkedin/published.ts',
  'scripts/receipts/run.ts',
  'scripts/receipts/git.ts',
  'scripts/verify-built.ts',
  'scripts/verify/raw.ts',
  'src/lib/github/publish.ts',
  'src/lib/github/client.ts',
  'src/lib/receipts/commit.ts',
  'src/lib/site/data.ts',
];

const DYNAMIC_IMPORT: Sample = ["import('x')", "export const x = import('./x.ts');"];

describe.each([
  ['the top folder', LIBRARY, './', '../'],
  ['items/', ITEM, '../', '../../'],
])('lint: src/lib/launch, %s', (_name, file, own, lib) => {
  const root = `${lib}../../`;

  it(
    'reports every banned global',
    async () => {
      expect(await wrong(Object.values(GLOBAL_SAMPLES), file, [GLOBALS])).toEqual([]);
    },
    TIMEOUT,
  );

  it(
    'reports every package and Node module',
    async () => {
      const modules = [
        ...NETWORK.flatMap((name) => [name, `node:${name}`]),
        'node:fs',
        'node:fs/promises',
        'node:child_process',
        'node:path',
        'zod',
      ];
      expect(await wrong(modules.map(all), file, [IMPORTS])).toEqual([]);
    },
    TIMEOUT,
  );

  it(
    'reports the files of NFR5.31, scripts/ and every loader',
    async () => {
      const samples = [
        ...BANNED_FILES.map((path) => all(`${root}${path}`)),
        all(`${root}scripts/verify/page.ts`),
        typed('PageDoc', `${root}scripts/verify/types.ts`),
        named('loadBrandData', `${lib}brand/load.ts`),
        named('loadWriting', `${lib}writing/load.ts`),
        named('loadTerms', `${lib}writing/terms.ts`),
        named('loadReceiptsExport', `${lib}receipts/load.ts`),
        named('readFacts', `${lib}receipts/facts/index.ts`),
        named('currentDigest', `${lib}receipts/facts/index.ts`),
      ];
      expect(await wrong(samples, file, [IMPORTS])).toEqual([]);
    },
    TIMEOUT,
  );

  it(
    'reports every other name from the three files it may use one name of',
    async () => {
      const shownNumbers = `${lib}../integrations/shown-numbers.ts`;
      const samples = [
        named('writeShownNumbers', shownNumbers),
        named('SHOWN_NUMBERS_FILE', shownNumbers),
        named('buildFields', `${lib}linkedin/fields.ts`),
        all(shownNumbers),
        all(`${lib}linkedin/fields.ts`),
        all(`${lib}writing/terms.ts`),
      ];
      expect(await wrong(samples, file, [IMPORTS])).toEqual([]);
    },
    TIMEOUT,
  );

  it(
    'reports import.meta and a dynamic import',
    async () => {
      const samples: Sample[] = [
        ['import.meta', 'export const x = import.meta.url;'],
        DYNAMIC_IMPORT,
      ];
      expect(await wrong(samples, file, [SYNTAX])).toEqual([]);
    },
    TIMEOUT,
  );

  it(
    'allows the pure functions it needs, its own files and types',
    async () => {
      const samples = [
        named('findTerms', `${lib}writing/terms.ts`),
        named('unresolvedWarnings', `${lib}../integrations/shown-numbers.ts`),
        named('currentEntryIndex', `${lib}linkedin/fields.ts`),
        named('pageId', `${lib}site/page-id.ts`),
        named('experienceRows', `${lib}site/views/profile.ts`),
        named('render', `${lib}github/render.ts`),
        named('proofWarnings', `${lib}receipts/proof.ts`),
        typed('LoadedBrandData', `${lib}brand/load.ts`),
        named('quote', `${own}text.ts`),
      ];
      expect(await wrong(samples, file, [])).toEqual([]);
    },
    TIMEOUT,
  );
});

describe('lint: scripts/launch', () => {
  it(
    'reports every banned global',
    async () => {
      const samples = ['fetch', 'WebSocket', 'XMLHttpRequest', 'Bun'].map(
        (name) => GLOBAL_SAMPLES[name] as Sample,
      );
      expect(await wrong(samples, SCRIPT, [GLOBALS])).toEqual([]);
    },
    TIMEOUT,
  );

  it(
    'reports every network and process module',
    async () => {
      const modules = [...NETWORK, 'child_process'].flatMap((name) => [name, `node:${name}`]);
      expect(await wrong(modules.map(all), SCRIPT, [IMPORTS])).toEqual([]);
      expect(await wrong([named('spawn', 'node:child_process')], SCRIPT, [IMPORTS])).toEqual([]);
    },
    TIMEOUT,
  );

  it(
    'reports the files of NFR5.31 and writeShownNumbers',
    async () => {
      const samples = [
        ...BANNED_FILES.map((path) => all(`../../${path}`)),
        named('writeShownNumbers', '../../src/integrations/shown-numbers.ts'),
      ];
      expect(await wrong(samples, SCRIPT, [IMPORTS])).toEqual([]);
    },
    TIMEOUT,
  );

  it(
    'reports every writing function and every whole-module form of node:fs',
    async () => {
      const samples: Sample[] = [
        ...['writeFile', 'rm', 'rename', 'mkdir'].map((name) => named(name, 'node:fs/promises')),
        named('writeFileSync', 'node:fs'),
        named('readFileSync', 'node:fs'),
        all('node:fs'),
        all('node:fs/promises'),
        ['default of node:fs', "import fs from 'node:fs';\nexport const y = fs;"],
        ['export * of node:fs', "export * from 'node:fs';"],
      ];
      expect(await wrong(samples, SCRIPT, [IMPORTS])).toEqual([]);
    },
    TIMEOUT,
  );

  it(
    'reports every read of the environment and a dynamic import',
    async () => {
      const samples: Sample[] = [
        ['process.env', 'export const x = process.env.HOME;'],
        ["process['env']", "export const x = process['env'];"],
        ['const { env } = process', 'const { env } = process;\nexport const x = env;'],
        ['({ env } = process)', 'let env;\n({ env } = process);\nexport const x = env;'],
        ['import.meta.env', 'export const x = import.meta.env;'],
        DYNAMIC_IMPORT,
      ];
      expect(await wrong(samples, SCRIPT, [SYNTAX])).toEqual([]);
    },
    TIMEOUT,
  );

  it(
    'allows reading, the loaders, and the two page helpers',
    async () => {
      const samples: Sample[] = [
        named('readFile', 'node:fs/promises'),
        named('statSync', 'node:fs'),
        named('join', 'node:path'),
        named('loadSite', '../verify/page.ts'),
        named('recordLinkProblems', '../verify/record-links.ts'),
        named('loadBrandData', '../../src/lib/brand/load.ts'),
        named('runItems', '../../src/lib/launch/items/index.ts'),
        ['import.meta.main', 'export const x = import.meta.main;'],
      ];
      expect(await wrong(samples, SCRIPT, [])).toEqual([]);
    },
    TIMEOUT,
  );

  it(
    'allows spawn in check-process.ts, and nothing else of that module',
    async () => {
      const path = 'node:child_process';
      expect(await wrong([named('spawn', path)], STARTER, [])).toEqual([]);
      const bad = [named('exec', path), named('fork', path), all(path), all('node:http')];
      expect(await wrong(bad, STARTER, [IMPORTS])).toEqual([]);
    },
    TIMEOUT,
  );
});

describe('lint: the final options are the U9 ones', () => {
  async function optionTexts(file: string): Promise<Record<string, string>> {
    const config = (await eslint.calculateConfigForFile(file)) as unknown as {
      rules: Record<string, unknown[]>;
    };
    return Object.fromEntries(FENCES.map((rule) => [rule, JSON.stringify(config.rules[rule])]));
  }

  it.each([
    [LIBRARY, 'src/lib/launch'],
    [ITEM, 'src/lib/launch'],
    [SCRIPT, 'Launch imports only'],
    [STARTER, 'Launch imports only'],
  ])(
    'for %s',
    async (file, words) => {
      const texts = await optionTexts(file);
      for (const rule of FENCES) {
        expect(texts[rule], rule).toContain(words);
      }
      expect(texts[IMPORTS]?.includes('"allowImportNames":["spawn"]')).toBe(file === STARTER);
    },
    TIMEOUT,
  );
});
