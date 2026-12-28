import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { RecordFile } from './digest.ts';
import { RecordFormatError, type Notice } from './errors.ts';

/**
 * The digest set (R-23): `R/aidlc-state.md`, every questions file and every
 * review file, and nothing else. Read with `node:fs` only.
 */

const QUESTIONS = /-questions\.md$/;
const REVIEW = /^review-\d+\.md$/;

/** Is this R-relative path in the digest set? Engine folders and `audit/` never are. */
export function selectDigestFile(relative: string): boolean {
  const segments = relative.split('/');
  if (segments.some((segment) => segment.startsWith('.aidlc-')) || segments[0] === 'audit') {
    return false;
  }
  const name = segments.at(-1) ?? '';
  if (segments.length === 1 && name === 'aidlc-state.md') {
    return true;
  }
  if (QUESTIONS.test(name)) {
    return true;
  }
  return segments.at(-2) === 'reviews' && REVIEW.test(name);
}

/** Selects the digest files from R-relative paths, in byte order. */
export function selectDigestFiles(relatives: readonly string[]): string[] {
  return relatives.filter(selectDigestFile).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

/** Every file under the record, R-relative with forward slashes, skipping engine folders. */
export function listRecordFiles(root: string, recordPath: string): string[] {
  const base = join(root, recordPath);
  const found: string[] = [];
  const walk = (folder: string, prefix: string): void => {
    let entries;
    try {
      entries = readdirSync(folder, { withFileTypes: true });
    } catch {
      throw new RecordFormatError(
        prefix === '' ? recordPath : `${recordPath}/${prefix}`,
        0,
        'folder cannot be read',
      );
    }
    for (const entry of entries) {
      if (entry.name.startsWith('.aidlc-')) {
        continue;
      }
      const relative = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
      if (entry.isDirectory()) {
        walk(join(folder, entry.name), relative);
      } else if (entry.isFile()) {
        found.push(relative);
      }
    }
  };
  walk(base, '');
  return found.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

export interface DigestSet {
  files: RecordFile[];
  notices: Notice[];
}

/**
 * Reads the digest set of the record with repo-relative paths. A file in a
 * `reviews/` folder that is not `review-N.md` is left out with a notice (R-05).
 */
export function readDigestSet(root: string, recordPath: string): DigestSet {
  const relatives = listRecordFiles(root, recordPath);
  const notices: Notice[] = [];
  for (const relative of relatives) {
    const segments = relative.split('/');
    if (
      segments.at(-2) === 'reviews' &&
      segments[0] !== 'audit' &&
      !REVIEW.test(segments.at(-1) ?? '')
    ) {
      notices.push({
        path: `${recordPath}/${relative}`,
        reason: 'not a review-N.md file; not read as a review',
      });
    }
  }
  const files = selectDigestFiles(relatives).map((relative) => {
    const path = `${recordPath}/${relative}`;
    try {
      return { path, content: readFileSync(join(root, path), 'utf8') };
    } catch {
      throw new RecordFormatError(path, 0, 'cannot be read');
    }
  });
  return { files, notices };
}
