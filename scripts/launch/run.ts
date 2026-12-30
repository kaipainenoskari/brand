/**
 * The launch check (u9 functional-spec W1): `bun run launch`.
 *
 * Takes the staleness, runs `bun run check`, then compares the site, the
 * GitHub profile and the LinkedIn checklist with brand data and prints eight
 * results and the by-hand list. It only reads. Exit code: 0 when all eight
 * items pass, 130 after Ctrl+C, otherwise 1.
 */
import { byHandGroups } from '../../src/lib/launch/by-hand.ts';
import { CHECK_FAILED, INTERRUPTED, launchFailed, noOptions } from '../../src/lib/launch/copy.ts';
import { runItems } from '../../src/lib/launch/items/index.ts';
import { exitCode, reportLines } from '../../src/lib/launch/report.ts';
import { errorText, quote, safeLine } from '../../src/lib/launch/text.ts';
import type { Staleness } from '../../src/lib/launch/types.ts';
import { checkProcess, type CheckPort } from './check-process.ts';
import { createSources, defaultPaths, type Sources } from './sources.ts';

export interface Output {
  log(line: string): void;
  error(line: string): void;
}

export interface LaunchDeps {
  /** The repository root, absolute. */
  root: string;
  now: () => number;
  check: CheckPort;
  sources: Sources;
  out: Output;
}

export function defaultDeps(): LaunchDeps {
  const paths = defaultPaths();
  return {
    root: paths.root,
    now: () => Date.now(),
    check: checkProcess({ root: paths.root }),
    sources: createSources(paths),
    out: {
      log: (line) => {
        console.log(line);
      },
      error: (line) => {
        console.error(line);
      },
    },
  };
}

/** Taken before the check, because the build could hide it; an error waits for item 8 (NFR10.42). */
async function takeStaleness(sources: Sources): Promise<Staleness> {
  try {
    return await sources.staleness();
  } catch (error) {
    return { kind: 'error', error };
  }
}

export async function main(
  args: readonly string[] = process.argv.slice(2),
  deps: LaunchDeps = defaultDeps(),
): Promise<number> {
  const { root, now, check, sources, out } = deps;
  const stop = (line: string, code: number): number => {
    out.error(safeLine(line, root));
    return code;
  };

  const [argument] = args;
  if (argument !== undefined) {
    return stop(noOptions(quote(argument)), 1);
  }
  try {
    const startedAtMs = now();
    const staleness = await takeStaleness(sources);
    const outcome = await check();
    if (outcome === 'interrupted') {
      return stop(INTERRUPTED, 130);
    }
    if (outcome === 'failed') {
      return stop(CHECK_FAILED, 1);
    }
    const inputs = { ...(await sources.load(startedAtMs)), staleness };
    const items = runItems(inputs);
    for (const line of reportLines(items, byHandGroups(inputs), root)) {
      out.log(line);
    }
    return exitCode(items);
  } catch (error) {
    return stop(launchFailed(errorText(error)), 1);
  }
}

if (import.meta.main) {
  process.exitCode = await main();
}
