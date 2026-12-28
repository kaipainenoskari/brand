import { join } from 'node:path';
import { BRAND_DATA_PATH, loadBrandData, type LoadedBrandData } from '../../src/lib/brand/load.ts';
import { formatIssue, loadWriting, type LoadedWriting } from '../../src/lib/writing/load.ts';
import { WritingError } from '../../src/lib/writing/types.ts';
import { loaderFailure } from '../../src/lib/github/copy.ts';

/**
 * Loads the profile's inputs for the two entry scripts (u7 logical-components):
 * brand data through U2's loader and the writing through U4's, unchanged.
 */

export interface SourceInputs {
  /** The repository root the writing is read from. */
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

export async function loadSources(
  inputs: SourceInputs,
): Promise<{ brand: LoadedBrandData; writing: LoadedWriting }> {
  const brand = await loadBrandData(inputs.brandPath);
  const writing = await loadWriting(
    inputs.root,
    inputs.termsFile === undefined ? {} : { termsFile: inputs.termsFile },
  );
  return { brand, writing };
}

/**
 * A loader failure as printed lines, each starting with `profile: `: one per
 * writing issue, one per line of a brand loader message (BR3.4).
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
