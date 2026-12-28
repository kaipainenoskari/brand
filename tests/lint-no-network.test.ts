import { readFileSync } from 'node:fs';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

// Feeds fixture snippets to ESLint as if they were files at a given path, so
// the no-network rules (NFR5.8, u3 NFR5.10) cannot silently stop working.
const eslint = new ESLint({ cwd: process.cwd() });
const RECEIPTS_FILE = 'scripts/receipts/lint-fixture.ts';
const FACTS_FILE = 'src/lib/receipts/facts/lint-fixture.ts';
const COMMIT_FILE = 'src/lib/receipts/commit.ts';

async function lintAs(fixture: string, filePath: string) {
  const code = readFileSync(`tests/fixtures/lint/${fixture}`, 'utf8');
  const [result] = await eslint.lintText(code, { filePath });
  return result?.messages ?? [];
}

describe('receipts no-network lint rules', () => {
  it('reports a fetch call in the receipts command', async () => {
    const messages = await lintAs('fetch-call.ts', RECEIPTS_FILE);
    expect(messages.map((message) => message.ruleId)).toContain('no-restricted-globals');
    expect(messages.every((message) => message.severity === 2)).toBe(true);
  }, 30_000);

  it('reports a fetch call in the record readers under src/lib/receipts/facts', async () => {
    const messages = await lintAs('fetch-call.ts', FACTS_FILE);
    expect(messages.map((message) => message.ruleId)).toContain('no-restricted-globals');
  }, 30_000);

  it('reports an http import in both places', async () => {
    for (const path of [RECEIPTS_FILE, FACTS_FILE]) {
      const messages = await lintAs('http-import.ts', path);
      expect(messages.map((message) => message.ruleId)).toContain('no-restricted-imports');
    }
  }, 30_000);

  it('allows a plain node:fs read', async () => {
    expect(await lintAs('fs-read.ts', RECEIPTS_FILE)).toEqual([]);
    expect(await lintAs('fs-read.ts', FACTS_FILE)).toEqual([]);
  }, 30_000);

  it("passes commit.ts's child_process import, but still bans the network there", async () => {
    const commit = await eslint.lintText(readFileSync(COMMIT_FILE, 'utf8'), {
      filePath: COMMIT_FILE,
    });
    expect(commit[0]?.messages ?? []).toEqual([]);
    const messages = await lintAs('http-import.ts', COMMIT_FILE);
    expect(messages.map((message) => message.ruleId)).toContain('no-restricted-imports');
  }, 30_000);

  it('reports a fetch call, an http import and child_process in the writing loader', async () => {
    const writingFile = 'src/lib/writing/x.ts';
    const fetchMessages = await lintAs('fetch-call.ts', writingFile);
    expect(fetchMessages.map((message) => message.ruleId)).toContain('no-restricted-globals');
    const importMessages = await lintAs('http-import.ts', 'scripts/writing-check.ts');
    expect(importMessages.map((message) => message.ruleId)).toContain('no-restricted-imports');
    const code =
      "import { execFileSync } from 'node:child_process';\nexport const run = execFileSync;\n";
    const [result] = await eslint.lintText(code, { filePath: writingFile });
    expect(result?.messages.map((message) => message.ruleId)).toContain('no-restricted-imports');
    expect(await lintAs('fs-read.ts', writingFile)).toEqual([]);
  }, 30_000);

  it('rejects an import of the site library from src/lib/receipts, and from commit.ts', async () => {
    const lint = async (code: string, filePath: string) =>
      (await eslint.lintText(code, { filePath }))[0]?.messages.map((message) => message.ruleId) ??
      [];
    const receiptsFile = 'src/lib/receipts/x.ts';
    expect(
      await lint(
        "import { shown } from '../site/shown.ts';\nexport const a = shown;\n",
        receiptsFile,
      ),
    ).toContain('no-restricted-imports');
    expect(
      await lint("import * as site from '../../lib/site';\nexport const a = site;\n", receiptsFile),
    ).toContain('no-restricted-imports');
    expect(
      await lint(
        "import { shown } from '../site/shown.ts';\nexport const a = shown;\n",
        COMMIT_FILE,
      ),
    ).toContain('no-restricted-imports');
    expect(
      await lint(
        "import { readFileSync } from 'node:fs';\nexport const a = readFileSync;\n",
        receiptsFile,
      ),
    ).toEqual([]);
  }, 30_000);

  it('still rejects fetch in src/lib/receipts with the new object in place', async () => {
    const messages = await lintAs('fetch-call.ts', 'src/lib/receipts/x.ts');
    expect(messages.map((message) => message.ruleId)).toContain('no-restricted-globals');
  }, 30_000);

  it('still bans child_process in the record readers', async () => {
    const code =
      "import { execFileSync } from 'node:child_process';\nexport const run = execFileSync;\n";
    const [result] = await eslint.lintText(code, { filePath: FACTS_FILE });
    expect(result?.messages.map((message) => message.ruleId)).toContain('no-restricted-imports');
  }, 30_000);
});
