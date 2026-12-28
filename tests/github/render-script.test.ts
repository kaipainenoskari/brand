import { readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { diskFiles, main, type RenderFiles } from '../../scripts/github/render.ts';
import type { SourceInputs } from '../../scripts/github/sources.ts';
import { TERMS_PATH } from '../../src/lib/writing/paths.ts';
import { brandPath, golden, writingRoot } from './fixtures.ts';

const TMP = join('tests', '.tmp', `render-script-${process.pid}`);

afterAll(async () => {
  await rm(TMP, { recursive: true, force: true });
});

function inputs(kind: 'today' | 'full'): SourceInputs {
  return { root: writingRoot(kind), brandPath: brandPath(kind), termsFile: TERMS_PATH };
}

function outPaths(kind: 'today' | 'full') {
  return {
    readme: join(writingRoot(kind), 'out/github/README.md'),
    fields: join(writingRoot(kind), 'out/github/fields.json'),
  };
}

function recorder() {
  const lines = { log: [] as string[], warn: [] as string[], error: [] as string[] };
  return {
    lines,
    out: {
      log: (line: string) => lines.log.push(line),
      warn: (line: string) => lines.warn.push(line),
      error: (line: string) => lines.error.push(line),
    },
  };
}

function memoryFiles(initial: Record<string, string> = {}): RenderFiles & {
  store: Map<string, string>;
} {
  const store = new Map(Object.entries(initial));
  return {
    store,
    read: (path) => Promise.resolve(store.get(path)),
    write: (path, text) => {
      store.set(path, text);
      return Promise.resolve();
    },
  };
}

describe('render script: bun run profile (BR3.2, BR7.1)', () => {
  it('writes both files, warns once per problem and exits 0', async () => {
    const { lines, out } = recorder();
    const files = memoryFiles();
    expect(await main([], inputs('today'), out, files)).toBe(0);
    const paths = outPaths('today');
    expect(files.store.get(paths.readme)).toBe(golden('README-today.md'));
    expect(files.store.get(paths.fields)).toBe(golden('fields-today.json'));
    expect(lines.warn).toHaveLength(13);
    expect(lines.warn.every((line) => line.startsWith('profile: '))).toBe(true);
    expect(lines.log).toEqual([
      'profile: wrote out/github/README.md and out/github/fields.json (13 warning(s))',
    ]);
    expect(lines.error).toEqual([]);
  });

  it('fails with the file named when a write fails', async () => {
    const { lines, out } = recorder();
    const files: RenderFiles = {
      read: () => Promise.resolve(undefined),
      write: () => Promise.reject(Object.assign(new Error('denied'), { code: 'EACCES' })),
    };
    expect(await main([], inputs('full'), out, files)).toBe(1);
    expect(lines.error).toEqual(['profile: cannot write out/github/README.md: EACCES']);
  });

  it('uses the message when a write error has no code', async () => {
    const { lines, out } = recorder();
    const files: RenderFiles = {
      read: () => Promise.resolve(undefined),
      write: () => Promise.reject(new Error('disk full')),
    };
    expect(await main([], inputs('full'), out, files)).toBe(1);
    expect(lines.error).toEqual(['profile: cannot write out/github/README.md: disk full']);
  });

  it('writes nothing and exits 1 on a loader failure (BR3.4)', async () => {
    const { lines, out } = recorder();
    const files = memoryFiles();
    const bad = { ...inputs('full'), brandPath: brandPath('invalid') };
    expect(await main([], bad, out, files)).toBe(1);
    expect(files.store.size).toBe(0);
    expect(lines.error.some((line) => line.includes('profile.shortBio'))).toBe(true);
  });

  it('refuses an unknown option', async () => {
    const { lines, out } = recorder();
    expect(await main(['--force'], inputs('full'), out, memoryFiles())).toBe(1);
    expect(lines.error).toEqual(['profile: unknown option --force']);
  });
});

describe('render script: bun run profile:check (BR7.3)', () => {
  const paths = outPaths('full');
  const matching = () =>
    memoryFiles({
      [paths.readme]: golden('README-full.md'),
      [paths.fields]: golden('fields-full.json'),
    });

  it('passes on matching files', async () => {
    const { lines, out } = recorder();
    expect(await main(['--check'], inputs('full'), out, matching())).toBe(0);
    expect(lines.log).toEqual(['profile:check: out/github is up to date (0 warning(s))']);
  });

  it('passes on CR LF files', async () => {
    const { out } = recorder();
    const files = memoryFiles({
      [paths.readme]: golden('README-full.md').replace(/\n/g, '\r\n'),
      [paths.fields]: golden('fields-full.json').replace(/\n/g, '\r\n'),
    });
    expect(await main(['--check'], inputs('full'), out, files)).toBe(0);
  });

  it('fails naming a stale README', async () => {
    const { lines, out } = recorder();
    const files = matching();
    files.store.set(paths.readme, 'old\n');
    expect(await main(['--check'], inputs('full'), out, files)).toBe(1);
    expect(lines.error).toEqual([
      'profile: out/github/README.md is out of date; run bun run profile and commit it',
    ]);
  });

  it('fails naming a missing fields.json', async () => {
    const { lines, out } = recorder();
    const files = matching();
    files.store.delete(paths.fields);
    expect(await main(['--check'], inputs('full'), out, files)).toBe(1);
    expect(lines.error).toEqual([
      'profile: out/github/fields.json is out of date; run bun run profile and commit it',
    ]);
  });
});

describe('render script: files on disk', () => {
  it('creates the folder, writes and reads back; a missing file reads as undefined', async () => {
    const path = join(TMP, 'out', 'github', 'README.md');
    await diskFiles.write(path, 'hello\n');
    expect(await readFile(path, 'utf8')).toBe('hello\n');
    expect(await diskFiles.read(path)).toBe('hello\n');
    expect(await diskFiles.read(join(TMP, 'missing.md'))).toBeUndefined();
  });
});
