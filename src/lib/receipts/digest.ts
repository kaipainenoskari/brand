import { createHash, type Hash } from 'node:crypto';

/**
 * The records digest (R-23, R-38a; TS-9; NFR design contract 4). Pure and
 * `node:crypto` only, so the receipts command (Bun) and the build (Node) give
 * the same digest on Windows, in GitHub Actions and on Vercel.
 */

export interface RecordFile {
  /** Repo-relative path; backslashes are turned into forward slashes. */
  path: string;
  content: string;
}

/** The export parts read from outside the digest-set files (R-38a), in hashing order. */
export interface DigestFacts {
  events: unknown;
  agents: unknown;
  context: unknown;
  fixSources: unknown;
}

const FACT_PARTS = ['events', 'agents', 'context', 'fixSources'] as const;

function normalised(files: readonly RecordFile[]): RecordFile[] {
  return files
    .map((file) => ({
      path: file.path.replace(/\\/g, '/'),
      content: file.content.replace(/\r\n/g, '\n'),
    }))
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

function hashFiles(hash: Hash, files: readonly RecordFile[]): void {
  for (const file of normalised(files)) {
    hash.update(file.path, 'utf8');
    hash.update('\n', 'utf8');
    hash.update(file.content, 'utf8');
  }
}

/**
 * Canonical JSON: object keys sorted at every depth, no spaces, LF only
 * (JSON.stringify writes no raw newlines). Undefined object values are
 * left out, as JSON.stringify does.
 */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortKeys(value));
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeys);
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
      a < b ? -1 : a > b ? 1 : 0,
    );
    return Object.fromEntries(entries.map(([key, entry]) => [key, sortKeys(entry)]));
  }
  return value;
}

/**
 * The version 1 digest: SHA-256 over, for each file in sorted path order, its
 * forward-slash path, a newline and its LF content. Kept for its tests and as
 * the file half of `digest`.
 */
export function recordsDigest(files: readonly RecordFile[]): string {
  const hash = createHash('sha256');
  hashFiles(hash, files);
  return hash.digest('hex');
}

/**
 * R-38a: SHA-256 over the R-23 files (as `recordsDigest`), then for each fact
 * part its name and canonical JSON. A change in any kept audit event, agent,
 * context entry or fix source changes the digest.
 */
export function digest(files: readonly RecordFile[], facts: DigestFacts): string {
  const hash = createHash('sha256');
  hashFiles(hash, files);
  for (const part of FACT_PARTS) {
    hash.update(`\n#${part}\n`, 'utf8');
    hash.update(canonicalJson(facts[part]), 'utf8');
  }
  return hash.digest('hex');
}
