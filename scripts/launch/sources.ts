import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { BRAND_DATA_PATH, loadBrandData } from '../../src/lib/brand/load.ts';
import { OUT_FILES as PROFILE_FILES } from '../../src/lib/github/render.ts';
import { errorText, safeLine } from '../../src/lib/launch/text.ts';
import type {
  FieldsFacts,
  LaunchInputs,
  Loaded,
  ShownFacts,
  Staleness,
} from '../../src/lib/launch/types.ts';
import { OUT_FILES as LINKEDIN_FILES } from '../../src/lib/linkedin/render.ts';
import { parseSnapshot, type SnapshotState } from '../../src/lib/linkedin/snapshot.ts';
import {
  currentDigest,
  DEFAULT_LOCATION,
  type RecordLocation,
} from '../../src/lib/receipts/facts/index.ts';
import { loadReceiptsExport, RECEIPTS_EXPORT_PATH } from '../../src/lib/receipts/load.ts';
import { isStale } from '../../src/lib/receipts/proof.ts';
import type { ReceiptsExport } from '../../src/lib/receipts/schema.ts';
import {
  loadWriting,
  parseFile,
  repoPath,
  type LoadedWriting,
} from '../../src/lib/writing/load.ts';
import { TERMS_PATH } from '../../src/lib/writing/paths.ts';
import { loadTerms } from '../../src/lib/writing/terms.ts';
import { loadPages } from './pages.ts';

/**
 * Loads every launch input once, as a value or as the error that stopped it
 * (u9 BR1.3, BR1.7, NFR10.41, NFR10.42). It only reads: U2 to U5's loaders
 * open their own files, and the rest goes through a port that can't write.
 */

/** The file `bun run build` writes; `sources.test.ts` keeps it equal to U5's constant. */
export const SHOWN_FILE = '.astro/shown-numbers.json';
const LEFTOVER_FOLDERS = ['out', 'out/github'] as const;

export interface ReadPort {
  read(path: string): Promise<string>;
  /** The file names in a folder; a missing folder has none. */
  list(path: string): Promise<string[]>;
}

function isMissing(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT';
}

export function diskReads(): ReadPort {
  return {
    read: (path) => readFile(path, 'utf8'),
    list: async (path) => {
      try {
        const entries = await readdir(path, { withFileTypes: true });
        return entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
      } catch (error) {
        if (isMissing(error)) {
          return [];
        }
        throw error;
      }
    },
  };
}

export interface SourcePaths {
  /** The repository root, absolute. */
  root: string;
  record: RecordLocation;
}

export function defaultPaths(root = '.'): SourcePaths {
  const absolute = resolve(root);
  return { root: absolute, record: { ...DEFAULT_LOCATION, root: absolute } };
}

export interface Sources {
  /** How the export compares with the record. Never throws (NFR10.42). */
  staleness(): Promise<Staleness>;
  load(startedAtMs: number): Promise<LaunchInputs>;
}

async function attempt<T>(run: () => T | Promise<T>): Promise<Loaded<T>> {
  try {
    return { ok: true, value: await run() };
  } catch (error) {
    return { ok: false, error };
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isListOf(value: unknown, isEntry: (entry: Record<string, unknown>) => boolean): boolean {
  return Array.isArray(value) && value.every((entry) => isObject(entry) && isEntry(entry));
}

const hasText = (entry: Record<string, unknown>, ...keys: string[]) =>
  keys.every((key) => typeof entry[key] === 'string');

/** The shape check of `isShownFile` in scripts/verify/shown.ts, plus `commit` and `unresolved` (BR6.2). */
function shownFacts(value: unknown): ShownFacts {
  const builtAtMs =
    isObject(value) && typeof value['builtAt'] === 'string'
      ? Date.parse(value['builtAt'])
      : Number.NaN;
  if (
    !isObject(value) ||
    Number.isNaN(builtAtMs) ||
    typeof value['commit'] !== 'string' ||
    !isListOf(
      value['numbers'],
      (entry) => hasText(entry, 'page', 'key', 'href') && typeof entry['value'] === 'number',
    ) ||
    !isListOf(value['unresolved'], (entry) => hasText(entry, 'page', 'key', 'reason'))
  ) {
    throw new Error(`${SHOWN_FILE} does not hold { builtAt, commit, numbers, unresolved }`);
  }
  return {
    builtAtMs,
    commit: value['commit'],
    numbers: value['numbers'] as ShownFacts['numbers'],
    unresolved: value['unresolved'] as ShownFacts['unresolved'],
  };
}

function fieldsFacts(value: unknown): FieldsFacts {
  if (isObject(value)) {
    const { name, bio, website } = value;
    if (typeof name === 'string' && typeof bio === 'string' && typeof website === 'string') {
      return { name, bio, website };
    }
  }
  throw new Error(`${PROFILE_FILES.fields}: name, bio and website must be text`);
}

export function createSources(paths: SourcePaths, reads: ReadPort = diskReads()): Sources {
  const { root, record } = paths;
  let exported: Loaded<ReceiptsExport> | undefined;
  let kept: Staleness | undefined;

  /** A file read by launch itself; an error names its repository path. */
  const readText = async (path: string): Promise<string> => {
    try {
      return await reads.read(join(root, path));
    } catch (cause) {
      throw new Error(`Cannot read ${path}: ${errorText(cause)}`, { cause });
    }
  };
  const readJson = async (path: string): Promise<unknown> => {
    const text = await readText(path);
    try {
      return JSON.parse(text);
    } catch (cause) {
      throw new Error(`${path} is not valid JSON`, { cause });
    }
  };

  // The export is loaded once, so items 5, 6 and 8 all see the same file.
  const loadExport = async (): Promise<Loaded<ReceiptsExport>> =>
    (exported ??= await attempt(() => loadReceiptsExport(join(root, RECEIPTS_EXPORT_PATH))));

  const staleness = async (): Promise<Staleness> => {
    const loaded = await loadExport();
    if (!loaded.ok) {
      kept = { kind: 'error', error: loaded.error };
      return kept;
    }
    const digest = await attempt(() => currentDigest(record));
    if (!digest.ok) {
      kept = { kind: 'error', error: digest.error };
    } else if (digest.value === null) {
      kept = { kind: 'audit-missing' };
    } else {
      kept = { kind: isStale(loaded.value.recordsDigest, digest.value) ? 'stale' : 'current' };
    }
    return kept;
  };

  /**
   * U4 names its files from the working folder. Launch names them from
   * `root`: the same in a real run, but not in a fixture.
   */
  const writing = async (): Promise<LoadedWriting> => {
    let loaded: LoadedWriting;
    try {
      loaded = await loadWriting(root);
    } catch (cause) {
      const prefix = repoPath(root);
      const message = safeLine(errorText(cause), root);
      throw new Error(prefix === '' ? message : message.replaceAll(`${prefix}/`, ''), { cause });
    }
    const local = <T extends { file: string }>(piece: T): T => ({
      ...piece,
      file: relative(root, resolve(piece.file)).replace(/\\/g, '/'),
    });
    return { ...loaded, guides: loaded.guides.map(local), notes: loaded.notes.map(local) };
  };

  const guideStarts = async (loaded: Loaded<LoadedWriting>): Promise<Map<string, number>> => {
    if (!loaded.ok) {
      throw loaded.error;
    }
    const starts = new Map<string, number>();
    for (const { file } of loaded.value.guides) {
      starts.set(file, parseFile(file, await readText(file), 'guide').bodyLine);
    }
    return starts;
  };

  /** No snapshot is normal: nothing was marked as published yet. */
  const snapshot = async (): Promise<SnapshotState> => {
    const path = LINKEDIN_FILES.snapshot;
    let text: string;
    try {
      text = await reads.read(join(root, path));
    } catch (cause) {
      if (isMissing(cause)) {
        return { kind: 'absent' };
      }
      throw new Error(`Cannot read ${path}: ${errorText(cause)}`, { cause });
    }
    const state = parseSnapshot(text);
    if (state.kind === 'broken') {
      throw new Error(`${path}: ${state.reason}`);
    }
    return state;
  };

  const leftovers = async (): Promise<string[]> => {
    const found: string[] = [];
    for (const folder of LEFTOVER_FOLDERS) {
      const names = await reads.list(join(root, folder));
      found.push(
        ...names.filter((name) => /^\..*\.tmp$/.test(name)).map((name) => `${folder}/${name}`),
      );
    }
    return found.sort();
  };

  return {
    staleness,
    async load(startedAtMs) {
      const taken = kept ?? (await staleness());
      const receipts = await loadExport();
      const commit: Loaded<string> = receipts.ok
        ? { ok: true, value: receipts.value.commit }
        : receipts;
      const loadedWriting = await attempt(writing);
      return {
        startedAtMs,
        staleness: taken,
        brand: await attempt(() => loadBrandData(join(root, BRAND_DATA_PATH))),
        writing: loadedWriting,
        terms: await attempt(() => loadTerms(join(root, TERMS_PATH))),
        guideStarts: await attempt(() => guideStarts(loadedWriting)),
        exported: receipts,
        shown: await attempt(async () => shownFacts(await readJson(SHOWN_FILE))),
        pages: await attempt(() => loadPages(root, commit)),
        readme: await attempt(() => readText(PROFILE_FILES.readme)),
        fields: await attempt(async () => fieldsFacts(await readJson(PROFILE_FILES.fields))),
        snapshot: await attempt(snapshot),
        leftovers: await attempt(leftovers),
      };
    },
  };
}
