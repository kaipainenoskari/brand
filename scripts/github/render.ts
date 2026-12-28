/**
 * `bun run profile` and `bun run profile:check` (u7 W2, W3; BR3.2, BR7.1,
 * BR7.3). Renders the GitHub profile from brand data and the writing, with no
 * token and no network. Without options it writes `out/github/README.md` and
 * `out/github/fields.json`; with `--check` it fails when either committed
 * file differs from a fresh render.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import {
  cannotWrite,
  checkPassed,
  problemLine,
  renderDone,
  staleFile,
  unknownOption,
} from '../../src/lib/github/copy.ts';
import { fieldsJson } from '../../src/lib/github/fields.ts';
import { OUT_FILES, render, staleFiles } from '../../src/lib/github/render.ts';
import { defaultInputs, loadSources, loaderMessage, type SourceInputs } from './sources.ts';

export interface RenderOutput {
  log(line: string): void;
  warn(line: string): void;
  error(line: string): void;
}

export interface RenderFiles {
  /** Undefined when the file cannot be read. */
  read(path: string): Promise<string | undefined>;
  write(path: string, text: string): Promise<void>;
}

/** Reads and writes on disk; `write` creates `out/github/` when missing. */
export const diskFiles: RenderFiles = {
  async read(path) {
    try {
      return await readFile(path, 'utf8');
    } catch {
      return undefined;
    }
  },
  async write(path, text) {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, text, 'utf8');
  },
};

function reasonOf(error: unknown): string {
  if (error instanceof Error) {
    const code = (error as Error & { code?: unknown }).code;
    return typeof code === 'string' ? code : error.message;
  }
  return String(error);
}

export async function main(
  args: readonly string[] = process.argv.slice(2),
  inputs: SourceInputs = defaultInputs(),
  out: RenderOutput = console,
  files: RenderFiles = diskFiles,
): Promise<number> {
  const unknown = args.find((arg) => arg !== '--check');
  if (unknown !== undefined) {
    out.error(unknownOption(unknown));
    return 1;
  }
  const check = args.includes('--check');

  let sources: Awaited<ReturnType<typeof loadSources>>;
  try {
    sources = await loadSources(inputs);
  } catch (error) {
    for (const line of loaderMessage(error)) {
      out.error(line);
    }
    return 1;
  }

  const result = render(sources.brand, sources.writing);
  for (const problem of result.problems) {
    out.warn(problemLine(problem.message));
  }
  const readmePath = join(inputs.root, OUT_FILES.readme);
  const fieldsPath = join(inputs.root, OUT_FILES.fields);

  if (check) {
    const stale = staleFiles(result, {
      'README.md': await files.read(readmePath),
      'fields.json': await files.read(fieldsPath),
    });
    for (const file of stale) {
      out.error(staleFile(file));
    }
    if (stale.length > 0) {
      return 1;
    }
    out.log(checkPassed(result.problems.length));
    return 0;
  }

  const writes: [string, string, string][] = [
    [readmePath, OUT_FILES.readme, result.readme],
    [fieldsPath, OUT_FILES.fields, fieldsJson(result.fields)],
  ];
  for (const [path, shown, text] of writes) {
    try {
      await files.write(path, text);
    } catch (error) {
      out.error(cannotWrite(shown, reasonOf(error)));
      return 1;
    }
  }
  out.log(renderDone(result.problems.length));
  return 0;
}

if (import.meta.main) {
  process.exit(await main());
}
