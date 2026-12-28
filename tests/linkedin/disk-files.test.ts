import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import * as nodeFs from 'node:fs/promises';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { diskFiles, reasonOf, temporaryPath, type DiskFs } from '../../scripts/linkedin/files.ts';

// The only U8 test that touches disk, and only under tests/.tmp/u8-disk/ (NFR10.31, NFR11.18).
const ROOT = 'tests/.tmp/u8-disk';

const realFs: DiskFs = {
  readFile: (path, encoding) => nodeFs.readFile(path, encoding),
  mkdir: (path, options) => nodeFs.mkdir(path, options),
  writeFile: (path, text, encoding) => nodeFs.writeFile(path, text, encoding),
  rename: (from, to) => nodeFs.rename(from, to),
  rm: (path, options) => nodeFs.rm(path, options),
};

async function caseDir(name: string): Promise<string> {
  const dir = join(ROOT, name);
  await mkdir(dir, { recursive: true });
  return dir;
}

beforeEach(async () => {
  await rm(ROOT, { recursive: true, force: true });
});

describe('temporaryPath', () => {
  it('puts a dot before the name and .tmp after it, in the same folder', () => {
    expect(temporaryPath(join('out', 'linkedin.md'))).toBe(join('out', '.linkedin.md.tmp'));
  });
});

describe('diskFiles().write (NFR11.18)', () => {
  it('replaces the target and leaves no temporary file', async () => {
    const dir = await caseDir('replace');
    const target = join(dir, 'out', 'linkedin.md');
    const files = diskFiles();
    await files.write(target, 'first\n');
    await files.write(target, 'second\n');
    expect(await readFile(target, 'utf8')).toBe('second\n');
    expect(await readdir(join(dir, 'out'))).toEqual(['linkedin.md']);
  });

  it('rejects on a directory target, leaving the directory and no temporary file', async () => {
    const dir = await caseDir('directory');
    const target = join(dir, 'linkedin.md');
    await mkdir(join(target, 'inside'), { recursive: true });
    await expect(diskFiles().write(target, 'text\n')).rejects.toThrow();
    expect(await readdir(target)).toEqual(['inside']);
    expect(await readdir(dir)).toEqual(['linkedin.md']);
  });

  it('keeps the target and removes the temporary file when rename throws EPERM', async () => {
    const dir = await caseDir('eperm');
    const target = join(dir, 'linkedin-published.json');
    await writeFile(target, 'old\n', 'utf8');
    const locked: DiskFs = {
      ...realFs,
      rename: () => Promise.reject(Object.assign(new Error('locked'), { code: 'EPERM' })),
    };
    let caught: unknown;
    try {
      await diskFiles(locked).write(target, 'new\n');
    } catch (error) {
      caught = error;
    }
    expect(reasonOf(caught)).toBe('EPERM');
    expect(await readFile(target, 'utf8')).toBe('old\n');
    expect(await readdir(dir)).toEqual(['linkedin-published.json']);
  });

  it('overwrites a crash leftover and leaves no temporary file', async () => {
    const dir = await caseDir('leftover');
    const target = join(dir, 'linkedin-published.json');
    await writeFile(temporaryPath(target), 'half a file', 'utf8');
    await diskFiles().write(target, '{}\n');
    expect(await readFile(target, 'utf8')).toBe('{}\n');
    expect(await readdir(dir)).toEqual(['linkedin-published.json']);
  });

  it('still rethrows the write error when the cleanup fails too', async () => {
    const dir = await caseDir('cleanup');
    const failing: DiskFs = {
      ...realFs,
      writeFile: () => Promise.reject(Object.assign(new Error('full'), { code: 'ENOSPC' })),
      rm: () => Promise.reject(new Error('cannot remove')),
    };
    await expect(diskFiles(failing).write(join(dir, 'x.md'), 'x')).rejects.toMatchObject({
      code: 'ENOSPC',
    });
  });
});

describe('diskFiles().read', () => {
  it('reads a file as text', async () => {
    const dir = await caseDir('read');
    await writeFile(join(dir, 'a.md'), 'café\n', 'utf8');
    expect(await diskFiles().read(join(dir, 'a.md'))).toEqual({ kind: 'text', text: 'café\n' });
  });

  it('gives absent for a missing file and an error with its code for a directory', async () => {
    const dir = await caseDir('read-errors');
    expect(await diskFiles().read(join(dir, 'missing.json'))).toEqual({ kind: 'absent' });
    const result = await diskFiles().read(dir);
    expect(result.kind).toBe('error');
    expect(result.kind === 'error' ? result.code : '').toMatch(/^E[A-Z]+$/);
  });
});

describe('reasonOf', () => {
  it('gives the code, else the message, else the text', () => {
    expect(reasonOf(Object.assign(new Error('x'), { code: 'EBUSY' }))).toBe('EBUSY');
    expect(reasonOf(new Error('no code'))).toBe('no code');
    expect(reasonOf('plain')).toBe('plain');
  });
});
