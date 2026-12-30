import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

// Lints snippets as if they were files in the U6 folders, so the fences
// (u6 NFR5.28, NFR10.35, TS-U6-5; lint blocks D1 and D2) cannot silently stop working.
const eslint = new ESLint({ cwd: process.cwd() });
const LIBRARY = 'src/lib/diagrams/x.ts';
const FENCES = ['no-restricted-imports', 'no-restricted-globals', 'no-restricted-syntax'];
const SET_HTML = 'astro/no-set-html-directive';
const TIMEOUT = 30_000;

async function ruleHits(code: string, filePath: string, rules: string[]): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? [])
    .filter((message) => message.ruleId !== null && rules.includes(message.ruleId))
    .map((message) => message.ruleId ?? '');
}

function importOf(path: string, name = 'x'): string {
  return `import * as ${name} from '${path}';\nexport const y = ${name};`;
}

describe('lint: src/lib/diagrams is pure (D1)', () => {
  it.each([
    ['fetch', "export const x = fetch('https://example.test/');"],
    ['process.env', 'export const x = process.env.HOME;'],
    ['Date.now()', 'export const x = Date.now();'],
    ['performance.now()', 'export const x = performance.now();'],
    ['globalThis', 'export const x = globalThis;'],
    ['Bun', 'export const x = Bun.version;'],
    ['import.meta', 'export const x = import.meta.url;'],
    ["import('x')", "export const x = import('x');"],
    ['node:fs', importOf('node:fs')],
    ['../site/data.ts', importOf('../site/data.ts')],
    [
      'a value import of ../receipts/shown.ts',
      "import { sourceKey } from '../receipts/shown.ts';\nexport const x = sourceKey;",
    ],
    [
      'a value import of ../receipts/schema.ts',
      "import { LOOP_EXITS } from '../receipts/schema.ts';\nexport const x = LOOP_EXITS;",
    ],
  ])(
    'reports %s',
    async (_name, code) => {
      expect((await ruleHits(code, LIBRARY, FENCES)).length).toBeGreaterThan(0);
    },
    TIMEOUT,
  );

  it.each([
    ['./replay.ts', importOf('./replay.ts')],
    [
      'import type from ../receipts/schema.ts',
      "import type { ReceiptsExport } from '../receipts/schema.ts';\nexport type X = ReceiptsExport;",
    ],
  ])(
    'allows %s',
    async (_name, code) => {
      expect(await ruleHits(code, LIBRARY, FENCES)).toEqual([]);
    },
    TIMEOUT,
  );

  it(
    'sets each fence once: two import patterns here, and still two for src/lib/github',
    async () => {
      const patternsOf = async (file: string) => {
        const config = (await eslint.calculateConfigForFile(file)) as unknown as {
          rules: Record<string, [string, { patterns?: unknown[] }]>;
        };
        return config.rules['no-restricted-imports']?.[1].patterns?.length;
      };
      expect(await patternsOf('src/lib/diagrams/replay.ts')).toBe(2);
      expect(await patternsOf('src/lib/github/readme.ts')).toBe(2);
    },
    TIMEOUT,
  );
});

describe('lint: no set:html in U6 markup (D2)', () => {
  it.each(['src/components/diagrams/x.astro', 'src/components/slots/x.astro'])(
    'reports set:html in %s',
    async (file) => {
      const code = '---\nconst a = "x";\n---\n<div set:html={a} />\n';
      expect(await ruleHits(code, file, [SET_HTML])).toEqual([SET_HTML]);
    },
    TIMEOUT,
  );

  it.each(['src/components/diagrams/x.astro', 'src/components/slots/x.astro'])(
    'allows escaped interpolation in %s',
    async (file) => {
      const code = '---\nconst a = "x";\n---\n<div>{a}</div>\n';
      expect(await ruleHits(code, file, [SET_HTML])).toEqual([]);
    },
    TIMEOUT,
  );
});
