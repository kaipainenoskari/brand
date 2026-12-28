/**
 * `bun run linkedin:published` (u8 W4; BR5.1 to BR5.4, BR7.5, NFR10.29,
 * NFR11.11 to NFR11.13, TS-U8-5). Records what Oskari just pasted into
 * LinkedIn as `out/linkedin-published.json`, then rewrites `out/linkedin.md`
 * so it shows "Nothing changed". Refuses, writing nothing, while there is any
 * problem. Writes the snapshot first and the checklist second.
 */

import { join } from 'node:path';
import {
  NOTHING_WRITTEN,
  cannotWriteChecklist,
  checklistWriteFailedAfterSnapshot,
  marked,
  nothingChanged,
  refused,
  refusedProblemLine,
  snapshotWriteFailed,
  unknownOption,
} from '../../src/lib/linkedin/copy.ts';
import { OUT_FILES, isStale, render } from '../../src/lib/linkedin/render.ts';
import { snapshotJson } from '../../src/lib/linkedin/snapshot.ts';
import { reasonOf } from './files.ts';
import {
  defaultDeps as defaultRenderDeps,
  prepare,
  type Prepared,
  type RenderDeps,
} from './render.ts';

export interface PublishedDeps extends RenderDeps {
  clock: () => Date;
}

export function defaultDeps(): PublishedDeps {
  return { ...defaultRenderDeps(), clock: () => new Date() };
}

/** The clock's local calendar date as `YYYY-MM-DD` (NFR10.29). */
export function localDate(date: Date): string {
  const pad = (value: number, width: number) => String(value).padStart(width, '0');
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

/** BR5.3: the snapshot is kept; the checklist is rewritten only when it differs. */
async function keepSnapshot(
  deps: PublishedDeps,
  prepared: Prepared,
  markedAt: string,
): Promise<number> {
  const path = join(deps.inputs.root, OUT_FILES.checklist);
  const committed = await deps.files.read(path);
  if (isStale(prepared.result, committed.kind === 'text' ? committed.text : undefined)) {
    try {
      await deps.files.write(path, prepared.result.markdown);
    } catch (error) {
      deps.out.error(cannotWriteChecklist(reasonOf(error)));
      return 1;
    }
  }
  deps.out.log(nothingChanged(markedAt));
  return 0;
}

/** BR5.1, BR5.4: the snapshot first, then the checklist rendered against it. */
async function markPublished(deps: PublishedDeps, prepared: Prepared): Promise<number> {
  const markedAt = localDate(deps.clock());
  const json = snapshotJson(prepared.result.fields, markedAt);
  try {
    await deps.files.write(join(deps.inputs.root, OUT_FILES.snapshot), json);
  } catch (error) {
    deps.out.error(snapshotWriteFailed(reasonOf(error)));
    return 1;
  }
  const fields = new Map(prepared.result.fields.map((field) => [field.fieldKey, field.text]));
  const again = render(prepared.brand, prepared.writing, { kind: 'valid', markedAt, fields });
  try {
    await deps.files.write(join(deps.inputs.root, OUT_FILES.checklist), again.markdown);
  } catch (error) {
    deps.out.error(checklistWriteFailedAfterSnapshot(reasonOf(error)));
    return 1;
  }
  deps.out.log(marked(markedAt, prepared.result.fields.length));
  return 0;
}

export async function main(
  args: readonly string[] = process.argv.slice(2),
  deps: PublishedDeps = defaultDeps(),
): Promise<number> {
  const [unknown] = args;
  if (unknown !== undefined) {
    deps.out.error(unknownOption(unknown));
    return 1;
  }
  const prepared = await prepare(deps);
  if (typeof prepared === 'number') {
    return prepared;
  }
  const { result, snapshot } = prepared;
  if (result.problems.length > 0) {
    deps.out.error(refused(result.problems.length));
    for (const problem of result.problems) {
      deps.out.error(refusedProblemLine(problem.message));
    }
    deps.out.error(NOTHING_WRITTEN);
    return 1;
  }
  if (snapshot.kind === 'valid' && result.changes.length === 0) {
    return keepSnapshot(deps, prepared, snapshot.markedAt);
  }
  return markPublished(deps, prepared);
}

if (import.meta.main) {
  process.exit(await main());
}
