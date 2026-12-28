import type { ShownNumbersPayload } from '../../integrations/shown-numbers.ts';
import type { LoadedBrandData } from '../brand/load.ts';
import type { ProfileFieldValues } from '../github/fields.ts';
import type { SnapshotState } from '../linkedin/snapshot.ts';
import type { ReceiptsExport } from '../receipts/schema.ts';
import type { LoadedWriting } from '../writing/load.ts';

/**
 * The launch check's shapes (u9 logical-components "Shared types"; entities).
 * Types only: every value reaches an item as one of these, never as a file, a
 * page's HTML or a process.
 */

/** An input that loaded, or the error that stopped it (TS-U9-5). */
export type Loaded<T> = { ok: true; value: T } | { ok: false; error: unknown };

/** How the export compares with the record, taken before the check (BR1.3). */
export type Staleness =
  { kind: 'current' | 'stale' | 'audit-missing' } | { kind: 'error'; error: unknown };

/** `.astro/shown-numbers.json`, with its build time in milliseconds. */
export type ShownFacts = Omit<ShownNumbersPayload, 'builtAt'> & { builtAtMs: number };

/** The three text values of `out/github/fields.json`. */
export type FieldsFacts = ProfileFieldValues;

/** A place on the site: a page id from `pageId`, and an element id on it. */
export interface LinkTarget {
  page: string;
  anchor: string | null;
}

export interface LinkFacts {
  /** The link's `data-testid`. */
  marker: string | null;
  text: string;
  href: string;
  /** Where it leads on the site; null for any other address. */
  target: LinkTarget | null;
  /** The nearest `h2` before it. */
  section: { id: string | null; text: string } | null;
}

/** One marked About row; each part keeps every match, so none and two both show (BR3.1). */
export interface RowFacts {
  kind: 'experience' | 'education';
  id: string;
  title: string[];
  subtitle: string[];
  dates: string[];
  summary: string[];
}

export interface PageFacts {
  /** The page id, such as `/about`. */
  id: string;
  /** The path in `dist/`, such as `about/index.html`. */
  file: string;
  h1: string | null;
  /** The text of every `h2`, in page order. */
  h2s: readonly string[];
  ids: ReadonlySet<string>;
  links: readonly LinkFacts[];
  rows: readonly RowFacts[];
  /** U5's record-link problems; empty on a page that is not a guide (BR7.3). */
  recordProblems: Loaded<readonly string[]>;
}

export interface PagesFacts {
  /** The parsed pages by page id. */
  pages: ReadonlyMap<string, PageFacts>;
  /** The ids of pages that are there but do not parse. */
  unreadable: ReadonlySet<string>;
}

/** Everything the items and the by-hand list read. */
export interface LaunchInputs {
  startedAtMs: number;
  staleness: Staleness;
  brand: Loaded<LoadedBrandData>;
  writing: Loaded<LoadedWriting>;
  terms: Loaded<string[]>;
  /** The file line each guide's body starts on, by `guide.file`. */
  guideStarts: Loaded<ReadonlyMap<string, number>>;
  exported: Loaded<ReceiptsExport>;
  shown: Loaded<ShownFacts>;
  pages: Loaded<PagesFacts>;
  readme: Loaded<string>;
  fields: Loaded<FieldsFacts>;
  snapshot: Loaded<SnapshotState>;
  /** Leftover temporary files in `out/`, as repo paths (BR11.2). */
  leftovers: Loaded<string[]>;
}

/** One reason an item failed. An empty `place` prints the message alone. */
export interface ItemProblem {
  place: string;
  message: string;
}

export interface CheckItem {
  number: number;
  name: string;
  status: 'PASS' | 'FAIL';
  problems: ItemProblem[];
  notes: string[];
  /** The LinkedIn part of items 1 to 4 (FR9.2). */
  byHandLine?: string;
}

/** An item's own part; `runItems` adds the rest, the by-hand line included. */
export type ItemCheck = (inputs: LaunchInputs) => Pick<CheckItem, 'problems' | 'notes'>;

/** One group of the by-hand list; a line without a box is information only. */
export interface ByHandGroup {
  title: string;
  lines: { text: string; box: boolean }[];
}
