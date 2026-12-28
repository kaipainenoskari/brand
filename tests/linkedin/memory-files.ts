import type { LinkedInFiles, ReadResult } from '../../scripts/linkedin/files.ts';

/**
 * An in-memory `LinkedInFiles` for the command tests (u8 logical-components
 * "Ports"). It records every read and write in order, can fail the n-th
 * write or a read of one path, and writes in one step (no temporary file).
 * Paths are kept with forward slashes, so Windows and POSIX joins match.
 */

export interface FileEvent {
  op: 'read' | 'write';
  path: string;
}

function key(path: string): string {
  return path.replace(/\\/g, '/');
}

function failure(code: string): Error {
  return Object.assign(new Error(`${code}: injected failure`), { code });
}

export class MemoryFiles implements LinkedInFiles {
  readonly events: FileEvent[] = [];
  private readonly texts = new Map<string, string>();
  private readonly readFailures = new Map<string, string>();
  private writeFailure: { n: number; code: string } | undefined;
  private writeCount = 0;

  constructor(initial: Record<string, string> = {}) {
    for (const [path, text] of Object.entries(initial)) {
      this.texts.set(key(path), text);
    }
  }

  /** The text stored at `path`, or undefined. */
  text(path: string): string | undefined {
    return this.texts.get(key(path));
  }

  set(path: string, text: string): void {
    this.texts.set(key(path), text);
  }

  /** Every write recorded so far, in order. */
  writes(): FileEvent[] {
    return this.events.filter((event) => event.op === 'write');
  }

  /** The `n`-th write (1-based) fails with an error carrying `code`. */
  failWrite(n: number, code: string): this {
    this.writeFailure = { n, code };
    return this;
  }

  /** Every read of `path` fails with an error carrying `code`. */
  failRead(path: string, code: string): this {
    this.readFailures.set(key(path), code);
    return this;
  }

  read(path: string): Promise<ReadResult> {
    this.events.push({ op: 'read', path: key(path) });
    const code = this.readFailures.get(key(path));
    if (code !== undefined) {
      return Promise.resolve({ kind: 'error', code });
    }
    const text = this.texts.get(key(path));
    return Promise.resolve(text === undefined ? { kind: 'absent' } : { kind: 'text', text });
  }

  write(path: string, text: string): Promise<void> {
    this.writeCount += 1;
    if (this.writeFailure !== undefined && this.writeFailure.n === this.writeCount) {
      return Promise.reject(failure(this.writeFailure.code));
    }
    this.events.push({ op: 'write', path: key(path) });
    this.texts.set(key(path), text);
    return Promise.resolve();
  }
}
