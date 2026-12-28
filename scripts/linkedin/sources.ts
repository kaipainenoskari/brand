/**
 * The LinkedIn checklist's inputs (u8 NFR8.8, BR3.2, BR3.3, W2 step 2): brand
 * data through U2's loader and the writing through U4's, both unchanged and
 * injectable so a test can see every path they read, and the snapshot through
 * the file port. Declared here rather than imported from `scripts/github/`,
 * which U8 may not import (NFR5.27).
 */

import { join } from 'node:path';
import { BRAND_DATA_PATH, loadBrandData, type LoadedBrandData } from '../../src/lib/brand/load.ts';
import { cannotRead, loaderFailure } from '../../src/lib/linkedin/copy.ts';
import { OUT_FILES } from '../../src/lib/linkedin/render.ts';
import {
  parseSnapshot,
  type BrokenSnapshot,
  type SnapshotState,
} from '../../src/lib/linkedin/snapshot.ts';
import {
  formatIssue,
  loadWriting,
  type LoadOptions,
  type LoadedWriting,
} from '../../src/lib/writing/load.ts';
import { WritingError } from '../../src/lib/writing/types.ts';
import type { LinkedInFiles } from './files.ts';

export interface SourceInputs {
  /** The repository root the writing and `out/` are under. */
  root: string;
  brandPath: string;
  /** The AI-DLC term list; defaults to the one under `root`. */
  termsFile?: string;
}

/** The real files: the working directory and `src/data/brand.yaml`. */
export function defaultInputs(root?: string): SourceInputs {
  return root === undefined
    ? { root: process.cwd(), brandPath: BRAND_DATA_PATH }
    : { root, brandPath: join(root, BRAND_DATA_PATH) };
}

/** The two loaders, injectable so NFR8.8's test can record what they read. */
export interface SourceLoaders {
  loadBrand(path: string): Promise<LoadedBrandData>;
  loadWriting(root: string, options: LoadOptions): Promise<LoadedWriting>;
}

export const DEFAULT_LOADERS: SourceLoaders = {
  loadBrand: (path) => loadBrandData(path),
  loadWriting: (root, options) => loadWriting(root, options),
};

export async function loadSources(
  inputs: SourceInputs,
  loaders: SourceLoaders,
): Promise<{ brand: LoadedBrandData; writing: LoadedWriting }> {
  const brand = await loaders.loadBrand(inputs.brandPath);
  const writing = await loaders.loadWriting(
    inputs.root,
    inputs.termsFile === undefined ? {} : { termsFile: inputs.termsFile },
  );
  return { brand, writing };
}

/**
 * A loader failure as printed lines, each starting with `linkedin: `: one per
 * writing issue, one per non-blank line of any other loader message.
 */
export function loaderMessage(error: unknown): string[] {
  if (error instanceof WritingError) {
    return error.issues.map((issue) => loaderFailure(formatIssue(issue)));
  }
  const text = error instanceof Error ? error.message : String(error);
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '')
    .map((line) => loaderFailure(line));
}

/** BR3.2, BR3.3: a missing file is absent; any other read failure or bad content is broken. */
export async function readSnapshot(
  files: LinkedInFiles,
  root: string,
): Promise<SnapshotState | BrokenSnapshot> {
  const read = await files.read(join(root, OUT_FILES.snapshot));
  if (read.kind === 'absent') {
    return { kind: 'absent' };
  }
  if (read.kind === 'error') {
    return { kind: 'broken', reason: cannotRead(read.code) };
  }
  return parseSnapshot(read.text);
}
