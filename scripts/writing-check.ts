/**
 * The writing check (u4 cicd-pipeline; security-design review fix, minor 5):
 * `bun run writing:check`, the first step of `bun run check`.
 *
 * It runs the writing loader before Astro reads the files, so every writing
 * problem is listed at once (NFR10.12) rather than only the first schema error
 * Astro meets. Warnings (drafts, missing sources, AI-DLC terms, skipped files)
 * print and pass; any fatal issue exits 1. The root is the working directory,
 * the repo root.
 */
import { formatIssue, loadWriting, type LoadOptions } from '../src/lib/writing/load.ts';
import { WritingError } from '../src/lib/writing/types.ts';

export interface CheckOutput {
  warn: (line: string) => void;
  error: (line: string) => void;
  log: (line: string) => void;
}

/** Runs the check and returns the exit code: 0 when nothing is fatal, 1 otherwise. */
export async function main(
  root: string = process.cwd(),
  options: LoadOptions = {},
  out: CheckOutput = console,
): Promise<number> {
  try {
    const loaded = await loadWriting(root, options);
    for (const issue of loaded.issues) {
      out.warn(formatIssue(issue));
    }
    out.log(
      `writing:check: ${loaded.guides.length} guide(s), ${loaded.notes.length} note(s), ${loaded.issues.length} warning(s), no fatal issue`,
    );
    return 0;
  } catch (error) {
    if (error instanceof WritingError) {
      for (const issue of error.issues) {
        out.error(formatIssue(issue));
      }
      out.error(`writing:check: ${error.issues.length} fatal issue(s); fix them before the build`);
    } else {
      out.error(`writing:check: ${error instanceof Error ? error.message : String(error)}`);
    }
    return 1;
  }
}

if (import.meta.main) {
  process.exit(await main());
}
