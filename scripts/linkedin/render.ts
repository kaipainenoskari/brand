/**
 * `bun run linkedin` and `bun run linkedin:check` (u8 W2, W3; BR7.1, BR7.3,
 * BR7.5, BR2.4, NFR10.26, NFR10.28). Renders the LinkedIn paste checklist
 * from brand data, the writing and the snapshot, with no network and no
 * environment. Without options it writes `out/linkedin.md`; with `--check` it
 * fails when the committed file differs from a fresh render, and never
 * writes. Problems are warnings and never change the exit code.
 */

import { join } from 'node:path';
import type { LoadedBrandData } from '../../src/lib/brand/load.ts';
import {
  CHECK_STALE,
  brokenSnapshot,
  cannotWriteChecklist,
  checkPassed,
  renderDone,
  unknownOption,
  warningLine,
} from '../../src/lib/linkedin/copy.ts';
import { OUT_FILES, isStale, render, type RenderResult } from '../../src/lib/linkedin/render.ts';
import type { SnapshotState } from '../../src/lib/linkedin/snapshot.ts';
import type { LoadedWriting } from '../../src/lib/writing/load.ts';
import { diskFiles, reasonOf, type LinkedInFiles } from './files.ts';
import {
  DEFAULT_LOADERS,
  defaultInputs,
  loadSources,
  loaderMessage,
  readSnapshot,
  type SourceInputs,
  type SourceLoaders,
} from './sources.ts';

export interface Output {
  log(line: string): void;
  warn(line: string): void;
  error(line: string): void;
}

export interface RenderDeps {
  inputs: SourceInputs;
  out: Output;
  files: LinkedInFiles;
  loaders: SourceLoaders;
}

export function defaultDeps(): RenderDeps {
  return { inputs: defaultInputs(), out: console, files: diskFiles(), loaders: DEFAULT_LOADERS };
}

export interface Prepared {
  brand: LoadedBrandData;
  writing: LoadedWriting;
  snapshot: SnapshotState;
  result: RenderResult;
}

/**
 * Loads the sources, reads the snapshot and renders. Returns exit code 1
 * after printing the loader lines or the broken-snapshot message; nothing is
 * written either way. Shared with `published.ts`.
 */
export async function prepare(deps: RenderDeps): Promise<Prepared | number> {
  let sources: Awaited<ReturnType<typeof loadSources>>;
  try {
    sources = await loadSources(deps.inputs, deps.loaders);
  } catch (error) {
    for (const line of loaderMessage(error)) {
      deps.out.error(line);
    }
    return 1;
  }
  const snapshot = await readSnapshot(deps.files, deps.inputs.root);
  if (snapshot.kind === 'broken') {
    deps.out.error(brokenSnapshot(snapshot.reason));
    return 1;
  }
  const result = render(sources.brand, sources.writing, snapshot);
  return { ...sources, snapshot, result };
}

async function check(deps: RenderDeps, result: RenderResult): Promise<number> {
  const committed = await deps.files.read(join(deps.inputs.root, OUT_FILES.checklist));
  if (isStale(result, committed.kind === 'text' ? committed.text : undefined)) {
    deps.out.error(CHECK_STALE);
    return 1;
  }
  deps.out.log(checkPassed(result.problems.length));
  return 0;
}

export async function main(
  args: readonly string[] = process.argv.slice(2),
  deps: RenderDeps = defaultDeps(),
): Promise<number> {
  const unknown = args.find((arg) => arg !== '--check');
  if (unknown !== undefined) {
    deps.out.error(unknownOption(unknown));
    return 1;
  }
  const prepared = await prepare(deps);
  if (typeof prepared === 'number') {
    return prepared;
  }
  const { result } = prepared;
  for (const problem of result.problems) {
    deps.out.warn(warningLine(problem.message));
  }
  if (args.includes('--check')) {
    return check(deps, result);
  }
  try {
    await deps.files.write(join(deps.inputs.root, OUT_FILES.checklist), result.markdown);
  } catch (error) {
    deps.out.error(cannotWriteChecklist(reasonOf(error)));
    return 1;
  }
  deps.out.log(renderDone(result.problems.length));
  return 0;
}

if (import.meta.main) {
  process.exit(await main());
}
