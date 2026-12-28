import { join, relative, resolve, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import { main } from '../../scripts/linkedin/render.ts';
import {
  DEFAULT_LOADERS,
  defaultInputs,
  loadSources,
  loaderMessage,
  readSnapshot,
  type SourceLoaders,
} from '../../scripts/linkedin/sources.ts';
import { GUIDES_DIR, NOTES_DIR, TERMS_PATH } from '../../src/lib/writing/paths.ts';
import { loadWriting } from '../../src/lib/writing/load.ts';
import { brandPath, snapshotText } from './fixtures.ts';
import { MemoryFiles } from './memory-files.ts';

describe('loadSources (NFR8.8)', () => {
  it('loads the real brand data and writing through the default loaders', async () => {
    const { brand, writing } = await loadSources(defaultInputs(), DEFAULT_LOADERS);
    expect(brand.data.profile.handle).toBe('kaipainenoskari');
    expect(writing.guides.length).toBeGreaterThan(0);
  });

  it('roots the inputs at a given folder', () => {
    expect(defaultInputs('repo')).toEqual({
      root: 'repo',
      brandPath: join('repo', 'src/data/brand.yaml'),
    });
    expect(defaultInputs()).toEqual({ root: process.cwd(), brandPath: 'src/data/brand.yaml' });
  });
});

describe('readSnapshot (BR3.2, BR3.3)', () => {
  it('reads a missing snapshot as absent', async () => {
    expect(await readSnapshot(new MemoryFiles(), 'root')).toEqual({ kind: 'absent' });
  });

  it('parses a snapshot that is there', async () => {
    const files = new MemoryFiles({ 'root/out/linkedin-published.json': snapshotText('valid') });
    const state = await readSnapshot(files, 'root');
    expect(state.kind).toBe('valid');
    expect(files.events).toEqual([{ op: 'read', path: 'root/out/linkedin-published.json' }]);
  });

  it('gives cannot read with the code for a read error other than ENOENT', async () => {
    const files = new MemoryFiles().failRead('root/out/linkedin-published.json', 'EACCES');
    expect(await readSnapshot(files, 'root')).toEqual({
      kind: 'broken',
      reason: 'cannot read (EACCES)',
    });
  });
});

describe('loaderMessage', () => {
  it('gives linkedin: lines naming the brand data field that failed', async () => {
    let caught: unknown;
    try {
      await DEFAULT_LOADERS.loadBrand(brandPath('invalid'));
    } catch (error) {
      caught = error;
    }
    const lines = loaderMessage(caught);
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.every((line) => line.startsWith('linkedin: '))).toBe(true);
    expect(lines.join('\n')).toContain('profile.shortBio');
  });

  it('gives one line per fatal writing issue', async () => {
    let caught: unknown;
    try {
      await loadWriting('tests/fixtures/writing/broken', { termsFile: TERMS_PATH });
    } catch (error) {
      caught = error;
    }
    const issues = (caught as { issues: readonly unknown[] }).issues;
    const lines = loaderMessage(caught);
    expect(lines).toHaveLength(issues.length);
    expect(lines.every((line) => line.startsWith('linkedin: writing: '))).toBe(true);
  });

  it('turns a thrown non-error into one line', () => {
    expect(loaderMessage('plain failure\n\n')).toEqual(['linkedin: plain failure']);
  });
});

describe('main on the real root reads only public inputs (NFR8.8)', () => {
  it('touches only src/data/, src/content/ and out/linkedin*', async () => {
    const seen: string[] = [];
    const recording: SourceLoaders = {
      loadBrand(path) {
        seen.push(path);
        return DEFAULT_LOADERS.loadBrand(path);
      },
      loadWriting(root, options) {
        seen.push(
          join(root, GUIDES_DIR),
          join(root, NOTES_DIR),
          options.termsFile ?? join(root, TERMS_PATH),
        );
        return DEFAULT_LOADERS.loadWriting(root, options);
      },
    };
    const files = new MemoryFiles();
    const lines: string[] = [];
    const out = {
      log: (l: string) => lines.push(l),
      warn: (l: string) => lines.push(l),
      error: (l: string) => lines.push(l),
    };
    const code = await main([], { inputs: defaultInputs(), out, files, loaders: recording });
    expect(code).toBe(0);
    seen.push(...files.events.map((event) => event.path));
    const repoPaths = seen.map((path) =>
      relative(process.cwd(), resolve(path)).split(sep).join('/'),
    );
    expect(repoPaths.length).toBeGreaterThanOrEqual(6);
    for (const path of repoPaths) {
      expect(path, path).toMatch(/^(?:src\/data\/|src\/content\/|out\/linkedin)/);
    }
    expect(files.writes().map((event) => event.path)).toEqual([
      join(process.cwd(), 'out/linkedin.md').split(sep).join('/'),
    ]);
  });
});
