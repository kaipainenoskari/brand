/**
 * The file port of the LinkedIn checklist scripts (u8 NFR11.18, BR3.2, BR3.3,
 * TS-U8-3). A read tells a missing file from one that cannot be read; a write
 * goes through `out/.<name>.tmp` and a rename, so a failed write never leaves
 * a half file, and the temporary file is removed on any failure.
 */

import * as nodeFs from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';

export type ReadResult =
  { kind: 'absent' } | { kind: 'text'; text: string } | { kind: 'error'; code: string };

export interface LinkedInFiles {
  read(path: string): Promise<ReadResult>;
  write(path: string, text: string): Promise<void>;
}

/** The file system calls `diskFiles` needs, injectable for tests. */
export interface DiskFs {
  readFile(path: string, encoding: 'utf8'): Promise<string>;
  mkdir(path: string, options: { recursive: true }): Promise<unknown>;
  writeFile(path: string, text: string, encoding: 'utf8'): Promise<void>;
  rename(from: string, to: string): Promise<void>;
  rm(path: string, options: { force: true }): Promise<void>;
}

const NODE_FS: DiskFs = {
  readFile: (path, encoding) => nodeFs.readFile(path, encoding),
  mkdir: (path, options) => nodeFs.mkdir(path, options),
  writeFile: (path, text, encoding) => nodeFs.writeFile(path, text, encoding),
  rename: (from, to) => nodeFs.rename(from, to),
  rm: (path, options) => nodeFs.rm(path, options),
};

/** `out/linkedin.md` is written through `out/.linkedin.md.tmp`. */
export function temporaryPath(target: string): string {
  return join(dirname(target), `.${basename(target)}.tmp`);
}

/** The error's string `code` (such as `EPERM`), otherwise its message. */
export function reasonOf(error: unknown): string {
  if (error instanceof Error) {
    const code = (error as Error & { code?: unknown }).code;
    return typeof code === 'string' ? code : error.message;
  }
  return String(error);
}

export function diskFiles(fs: DiskFs = NODE_FS): LinkedInFiles {
  return {
    async read(path) {
      try {
        return { kind: 'text', text: await fs.readFile(path, 'utf8') };
      } catch (error) {
        const code = reasonOf(error);
        return code === 'ENOENT' ? { kind: 'absent' } : { kind: 'error', code };
      }
    },
    async write(path, text) {
      const temporary = temporaryPath(path);
      try {
        await fs.mkdir(dirname(path), { recursive: true });
        await fs.writeFile(temporary, text, 'utf8');
        await fs.rename(temporary, path);
      } catch (error) {
        await fs.rm(temporary, { force: true }).catch(() => undefined);
        throw error;
      }
    },
  };
}
