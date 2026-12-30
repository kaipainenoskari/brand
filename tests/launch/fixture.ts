import { readFileSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import type { CheckPort } from '../../scripts/launch/check-process.ts';
import type { LaunchDeps } from '../../scripts/launch/run.ts';
import { createSources, defaultPaths, type Sources } from '../../scripts/launch/sources.ts';
import { buildReceipts } from '../../scripts/receipts/run.ts';
import { findDrafts } from '../../src/lib/brand/drafts.ts';
import { loadBrandData } from '../../src/lib/brand/load.ts';
import type { BrandData } from '../../src/lib/brand/schema.ts';
import { fieldsJson } from '../../src/lib/github/fields.ts';
import { OUT_FILES, render } from '../../src/lib/github/render.ts';
import { runItems } from '../../src/lib/launch/items/index.ts';
import type {
  LaunchInputs,
  LinkFacts,
  Loaded,
  PageFacts,
  RowFacts,
} from '../../src/lib/launch/types.ts';
import { DEFAULT_LOCATION } from '../../src/lib/receipts/facts/index.ts';
import type { ReceiptsExport } from '../../src/lib/receipts/schema.ts';
import {
  resolvedHref,
  resolveShownSource,
  type ShownSource,
} from '../../src/lib/receipts/shown.ts';
import { loadWriting } from '../../src/lib/writing/load.ts';

/**
 * The launch fixture (u9 logical-components "The fixture"): a complete small
 * repository that passes all eight items. Its `dist/`, `.astro/` and record
 * folders would be ignored by git, so the committed inputs have other names
 * and this helper puts everything in place under tests/.tmp/launch/. A missing
 * input makes the copy throw.
 */

export const FIXTURES = 'tests/fixtures/launch';
const BUILT = 'tests/.tmp/launch';
const COMPLETE = `${FIXTURES}/complete`;

/** The commit every fixture record link names. */
export const COMMIT = 'a'.repeat(40);
/** The fixed start time; the fixture's build ends one minute later. */
export const STARTED_AT = Date.parse('2026-12-28T12:00:00.000Z');
export const BUILT_AT = STARTED_AT + 60_000;

const built: string[] = [];

/** HTML that U5's page parser refuses. */
export const UNPARSABLE = '</p>';

/** Writes one text file under a built fixture. */
export async function put(root: string, path: string, text: string): Promise<void> {
  await mkdir(dirname(join(root, path)), { recursive: true });
  await writeFile(join(root, path), text, 'utf8');
}

/** One number of the export, as U5's pages record it. */
function shownNumber(exported: ReceiptsExport, page: string, key: string, source?: ShownSource) {
  const resolved = resolveShownSource(
    exported,
    source ?? ({ kind: 'receipt', key } as ShownSource),
  );
  if (resolved === undefined) {
    throw new Error(`the fixture export has no ${key}`);
  }
  const number = { page, key, value: resolved.value, href: resolvedHref(COMMIT, resolved) };
  return source === undefined ? number : { ...number, source, label: key };
}

export async function buildFixture(name: string): Promise<{ root: string; startedAtMs: number }> {
  await mkdir(BUILT, { recursive: true });
  const root = resolve(await mkdtemp(join(BUILT, `${name}-`)));
  built.push(root);

  // 1. The committed inputs, in their real places.
  await cp(`${COMPLETE}/brand.yaml`, join(root, 'src/data/brand.yaml'));
  await cp(`${COMPLETE}/aidlc-terms.yaml`, join(root, 'src/data/aidlc-terms.yaml'));
  await cp(`${COMPLETE}/content`, join(root, 'src/content'), { recursive: true });
  await cp(`${COMPLETE}/site`, join(root, 'dist'), { recursive: true });

  // 2. The record and the rules folder.
  await cp('tests/fixtures/record', join(root, DEFAULT_LOCATION.recordPath), { recursive: true });
  await cp('tests/fixtures/memory', join(root, DEFAULT_LOCATION.memoryPath), { recursive: true });

  // 3. The export, counted from that record by U3's own code.
  const { exported } = buildReceipts({
    root,
    git: { head: () => COMMIT, isDirty: () => false },
    now: () => new Date(STARTED_AT),
  });
  await put(root, 'src/data/receipts.json', `${JSON.stringify(exported, null, 2)}\n`);

  // 4. The GitHub profile files, rendered by U7's own code.
  const profile = render(
    await loadBrandData(join(root, 'src/data/brand.yaml')),
    await loadWriting(root),
  );
  await put(root, OUT_FILES.readme, profile.readme);
  await put(root, OUT_FILES.fields, fieldsJson(profile.fields));

  // 5. The numbers the build showed.
  const numbers = [
    shownNumber(exported, '/', 'decisions'),
    shownNumber(exported, '/', 'review-findings'),
    shownNumber(exported, '/', 'stages-done'),
    shownNumber(exported, '/record', 'findings.total', { kind: 'findings', measure: 'total' }),
  ];
  await put(
    root,
    '.astro/shown-numbers.json',
    `${JSON.stringify({ builtAt: new Date(BUILT_AT).toISOString(), commit: COMMIT, numbers, unresolved: [] }, null, 2)}\n`,
  );
  return { root, startedAtMs: STARTED_AT };
}

/** Removes the folders this test file built, and nothing else. */
export async function removeFixtures(): Promise<void> {
  for (const root of built.splice(0)) {
    await rm(root, { recursive: true, force: true });
  }
}

/**
 * What `main` needs to run on a built fixture: the real sources, a check
 * that passed, a fixed clock and an output that keeps its lines. `calls` notes
 * the ports in the order they were used.
 */
export function runDeps(
  root: string,
  changes: Partial<Sources> & { check?: CheckPort } = {},
): { deps: LaunchDeps; calls: string[]; lines: string[]; errors: string[] } {
  const calls: string[] = [];
  const lines: string[] = [];
  const errors: string[] = [];
  const sources = { ...createSources(defaultPaths(root)), ...changes };
  const check = changes.check ?? (() => Promise.resolve('passed'));
  return {
    calls,
    lines,
    errors,
    deps: {
      root,
      now: () => {
        calls.push('now');
        return STARTED_AT;
      },
      check: () => {
        calls.push('check');
        return check();
      },
      sources: {
        staleness: () => {
          calls.push('staleness');
          return sources.staleness();
        },
        load: (startedAtMs) => {
          calls.push('load');
          return sources.load(startedAtMs);
        },
      },
      out: {
        log: (line) => {
          lines.push(line);
        },
        error: (line) => {
          errors.push(line);
        },
      },
    },
  };
}

/** Every input of a new fixture, through launch's real loaders. */
export async function loadFixture(name: string): Promise<LaunchInputs> {
  const { root, startedAtMs } = await buildFixture(name);
  const sources = createSources(defaultPaths(root));
  await sources.staleness();
  return sources.load(startedAtMs);
}

/** Rewrites one text file of a built fixture. */
export async function rewrite(
  root: string,
  path: string,
  edit: (text: string) => string,
): Promise<void> {
  const before = await readFile(join(root, path), 'utf8');
  const after = edit(before);
  if (after === before) {
    throw new Error(`the edit changed nothing in ${path}`);
  }
  await writeFile(join(root, path), after, 'utf8');
}

/** A golden report, with any CR LF from a Windows checkout read as LF. */
export function golden(name: string): string {
  return readFileSync(`${FIXTURES}/golden/${name}`, 'utf8').replace(/\r\n/g, '\n');
}

/** The value of an input that must have loaded. */
export function value<T>(input: Loaded<T>): T {
  if (!input.ok) {
    throw input.error;
  }
  return input.value;
}

/** A changed copy of the inputs; the loaded object is never edited. */
export function change(inputs: LaunchInputs, edit: (copy: LaunchInputs) => void): LaunchInputs {
  const copy = structuredClone(inputs);
  edit(copy);
  return copy;
}

/** A copy with other brand data, its drafts worked out again. */
export function changeBrand(inputs: LaunchInputs, edit: (data: BrandData) => void): LaunchInputs {
  return change(inputs, (copy) => {
    const brand = value(copy.brand);
    edit(brand.data);
    brand.drafts = findDrafts(brand.data);
  });
}

export type EditablePage = Omit<PageFacts, 'h2s' | 'ids' | 'links' | 'rows'> & {
  h2s: string[];
  ids: Set<string>;
  links: LinkFacts[];
  rows: RowFacts[];
};

/** A copy with one built page changed. */
export function changePage(
  inputs: LaunchInputs,
  id: string,
  edit: (page: EditablePage) => void,
): LaunchInputs {
  return change(inputs, (copy) => {
    const page = value(copy.pages).pages.get(id);
    if (page === undefined) {
      throw new Error(`the fixture has no page ${id}`);
    }
    edit(page as EditablePage);
  });
}

/** A copy without one built page. */
export function withoutPage(inputs: LaunchInputs, id: string): LaunchInputs {
  return change(inputs, (copy) => {
    if (!(value(copy.pages).pages as Map<string, PageFacts>).delete(id)) {
      throw new Error(`the fixture has no page ${id}`);
    }
  });
}

/** The inputs with the README and fields that U7 renders from their brand data. */
export function renderAgain(inputs: LaunchInputs): LaunchInputs {
  const { readme, fields } = render(value(inputs.brand), value(inputs.writing));
  return { ...inputs, readme: { ok: true, value: readme }, fields: { ok: true, value: fields } };
}

/** The numbers of the items that fail, so a case can name them exactly (NFR10.46). */
export function failing(inputs: LaunchInputs): number[] {
  return runItems(inputs)
    .filter((item) => item.status === 'FAIL')
    .map((item) => item.number);
}

/** One item's problems as the report words them. */
export function problemsOf(inputs: LaunchInputs, number: number): string[] {
  const item = runItems(inputs)[number - 1];
  return (item?.problems ?? []).map(({ place, message }) =>
    place === '' ? message : `${place}: ${message}`,
  );
}

/** A copy with an edited README. */
export function changeReadme(inputs: LaunchInputs, edit: (text: string) => string): LaunchInputs {
  const before = value(inputs.readme);
  const after = edit(before);
  if (after === before) {
    throw new Error('the edit changed nothing in the README');
  }
  return { ...inputs, readme: { ok: true, value: after } };
}
