import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import {
  formatProofWarning,
  shownNumberWarnings,
  type ProofWarning,
  type ShownNumber,
} from '../lib/receipts/proof.ts';
import {
  collected,
  resetCollector,
  type Collector,
  type UnresolvedNumber,
} from '../lib/site/shown.ts';

/**
 * The shown-numbers integration (BR2.4; W4; TS-17). At the start of a build it
 * empties the collector; at the end it runs the per-number proof check over
 * every number every page drew (so numbers from components are covered too),
 * prints each warning, and writes `<root>/.astro/shown-numbers.json`: the
 * drawn numbers, for `verify:built` to compare against the built pages, and
 * the numbers it could not draw, for the launch check (u9 BR6.1).
 */

export const SHOWN_NUMBERS_FILE = '.astro/shown-numbers.json';

export interface ShownNumbersPayload {
  builtAt: string;
  commit: string;
  numbers: ShownNumber[];
  /** The numbers no page could draw; always written, even when empty (u9 NFR11.21). */
  unresolved: UnresolvedNumber[];
}

/** The file operations `writeShownNumbers` needs, injectable for tests. */
export interface WriteFs {
  mkdir(path: string, options: { recursive: true }): Promise<unknown>;
  writeFile(path: string, text: string, encoding: 'utf8'): Promise<void>;
  rename(from: string, to: string): Promise<void>;
  rm(path: string, options: { force: true }): Promise<void>;
}

const NODE_FS: WriteFs = { mkdir, writeFile, rename, rm };

type PageAndKey = Pick<ShownNumber, 'page' | 'key'>;

function byPageThenKey(a: PageAndKey, b: PageAndKey): number {
  return a.page.localeCompare(b.page) || a.key.localeCompare(b.key);
}

/**
 * One `untraceable-number` per number that could not be drawn, in the order
 * given. The build and the launch check both use it, so both say the same
 * words (u9 BR6.1). Pure; it never throws.
 */
export function unresolvedWarnings(entries: readonly UnresolvedNumber[]): ProofWarning[] {
  return entries.map((entry) => {
    const problem =
      entry.reason === 'not in the export'
        ? 'is not in the export'
        : `was not drawn: ${entry.reason}`;
    return {
      code: 'untraceable-number',
      page: entry.page,
      subject: entry.key,
      message: `page ${entry.page}: ${entry.key} ${problem}`,
    };
  });
}

/**
 * The end-of-build proof check: `shownNumberWarnings` over the full list,
 * page by page, plus one `untraceable-number` per number that could not be
 * drawn. Pure; it never throws.
 */
export function checkCollected(collector: Readonly<Collector>): ProofWarning[] {
  const context = collector.context;
  const pages = [...new Set(collector.numbers.map((number) => number.page))].sort();
  const warnings: ProofWarning[] = [];
  for (const page of pages) {
    warnings.push(
      ...shownNumberWarnings({
        shown: collector.numbers.filter((number) => number.page === page),
        receipts: context?.exported.receipts ?? [],
        commit: context?.commit ?? '',
        exported: context?.exported,
      }),
    );
  }
  warnings.push(...unresolvedWarnings(collector.unresolved));
  return warnings;
}

/**
 * Writes the payload with both its lists sorted by page then key, through
 * `<file>.tmp` and a rename, so a failed write never leaves a half file.
 * Any failure throws an error naming the path (BR2.4).
 */
export async function writeShownNumbers(
  path: string,
  payload: ShownNumbersPayload,
  fs: WriteFs = NODE_FS,
): Promise<void> {
  const sorted: ShownNumbersPayload = {
    builtAt: payload.builtAt,
    commit: payload.commit,
    numbers: [...payload.numbers].sort(byPageThenKey),
    unresolved: [...payload.unresolved].sort(byPageThenKey),
  };
  const temporary = `${path}.tmp`;
  try {
    await fs.mkdir(dirname(path), { recursive: true });
    await fs.writeFile(temporary, `${JSON.stringify(sorted, null, 2)}\n`, 'utf8');
    await fs.rename(temporary, path);
  } catch (cause) {
    await fs.rm(temporary, { force: true }).catch(() => undefined);
    throw new Error(`shown numbers: cannot write ${path}: ${String(cause)}`, { cause });
  }
}

export interface ShownNumbersOptions {
  fs?: WriteFs;
  now?: () => Date;
  print?: (line: string) => void;
}

export function shownNumbers(options: ShownNumbersOptions = {}): AstroIntegration {
  const print = options.print ?? ((line: string) => console.warn(line));
  const now = options.now ?? (() => new Date());
  let root: string | undefined;
  return {
    name: 'brand-shown-numbers',
    hooks: {
      'astro:config:done': ({ config }) => {
        root = fileURLToPath(config.root);
      },
      'astro:build:start': () => {
        resetCollector();
      },
      'astro:build:done': async () => {
        if (root === undefined) {
          throw new Error(
            'shown numbers: astro:config:done never ran, so the project root is unknown',
          );
        }
        const state = collected();
        for (const warning of checkCollected(state)) {
          print(formatProofWarning(warning));
        }
        await writeShownNumbers(
          join(root, SHOWN_NUMBERS_FILE),
          {
            builtAt: now().toISOString(),
            commit: state.context?.commit ?? '',
            numbers: state.numbers,
            unresolved: state.unresolved,
          },
          options.fs,
        );
      },
    },
  };
}
