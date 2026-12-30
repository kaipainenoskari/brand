import { main as publishedMain } from '../../scripts/linkedin/published.ts';
import { main as renderMain, type Output } from '../../scripts/linkedin/render.ts';
import {
  DEFAULT_LOADERS,
  type SourceInputs,
  type SourceLoaders,
} from '../../scripts/linkedin/sources.ts';
import { OUT_FILES } from '../../src/lib/linkedin/render.ts';
import { TERMS_PATH } from '../../src/lib/writing/paths.ts';
import { brandPath, writingRoot, type BrandFixture, type WritingFixture } from './fixtures.ts';
import { MemoryFiles } from './memory-files.ts';

/**
 * Runs the two entry scripts' `main()` in-process, always with the in-memory
 * file port and fixture inputs, so no command test can write the real `out/`
 * (u8 NFR10.31). Every printed line is collected in one ordered list.
 */

export interface RunState {
  brand: BrandFixture;
  writing: WritingFixture;
  /** The file port; a fresh empty one when left out. */
  files?: MemoryFiles;
  /** The loaders; the real ones on the fixture paths when left out. */
  loaders?: SourceLoaders;
  /** Inputs to use instead of the fixture paths (the real-root test). */
  inputs?: SourceInputs;
}

export interface PrintedLine {
  stream: 'log' | 'warn' | 'error';
  text: string;
}

export interface RunResult {
  code: number;
  /** Every printed line, in order. */
  lines: string[];
  printed: PrintedLine[];
  files: MemoryFiles;
}

export function inputsFor(state: Pick<RunState, 'brand' | 'writing'>): SourceInputs {
  return {
    root: writingRoot(state.writing),
    brandPath: brandPath(state.brand),
    termsFile: TERMS_PATH,
  };
}

/** Where the two files live for a state, with forward slashes. */
export function pathsFor(state: Pick<RunState, 'brand' | 'writing'>): {
  checklist: string;
  snapshot: string;
} {
  const root = writingRoot(state.writing);
  return { checklist: `${root}/${OUT_FILES.checklist}`, snapshot: `${root}/${OUT_FILES.snapshot}` };
}

function collector(printed: PrintedLine[]): Output {
  return {
    log: (text) => printed.push({ stream: 'log', text }),
    warn: (text) => printed.push({ stream: 'warn', text }),
    error: (text) => printed.push({ stream: 'error', text }),
  };
}

function depsFor(state: RunState, printed: PrintedLine[], files: MemoryFiles) {
  return {
    inputs: state.inputs ?? inputsFor(state),
    out: collector(printed),
    files,
    loaders: state.loaders ?? DEFAULT_LOADERS,
  };
}

function result(code: number, printed: PrintedLine[], files: MemoryFiles): RunResult {
  return { code, lines: printed.map((line) => line.text), printed, files };
}

export async function runRender(args: readonly string[], state: RunState): Promise<RunResult> {
  const printed: PrintedLine[] = [];
  const files = state.files ?? new MemoryFiles();
  const code = await renderMain(args, depsFor(state, printed, files));
  return result(code, printed, files);
}

export async function runPublished(
  args: readonly string[],
  state: RunState,
  clock: () => Date,
): Promise<RunResult> {
  const printed: PrintedLine[] = [];
  const files = state.files ?? new MemoryFiles();
  const code = await publishedMain(args, { ...depsFor(state, printed, files), clock });
  return result(code, printed, files);
}
