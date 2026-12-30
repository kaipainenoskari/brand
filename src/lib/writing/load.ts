import type { Dirent } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';
import { isScalar, LineCounter, parseDocument } from 'yaml';
import { checkAll, checkPiece, type PieceSummary } from './check.ts';
import { GUIDES_DIR, NOTES_DIR, README, TERMS_PATH, slugOf } from './paths.ts';
import { normaliseText, scanLines } from './scan.ts';
import {
  DATE_QUOTES_MESSAGE,
  guideFrontMatter,
  noteFrontMatter,
  type GuideFrontMatter,
  type NoteFrontMatter,
} from './schema.ts';
import { linesText, splitGuide } from './split.ts';
import { loadTerms } from './terms.ts';
import {
  WritingError,
  formatPlace,
  type Guide,
  type Kind,
  type Note,
  type Piece,
  type WritingIssue,
} from './types.ts';

/**
 * The writing loader (u4 functional-spec W1; TS-12; security-design contract
 * 3). It reads the two folders with `node:fs` only, parses each front matter
 * with core-schema YAML (warnings as errors, like the brand data), runs the
 * schemas and every check on every file, and then throws one `WritingError`
 * listing every fatal issue (NFR10.12). Without a fatal issue it returns the
 * pieces and the warnings. Nothing here imports `astro:content`; the build's
 * memoised entry point is `build.ts`.
 */

export interface LoadOptions {
  /** The term list; defaults to `<root>/src/data/aidlc-terms.yaml`. */
  termsFile?: string;
}

export interface LoadedWriting {
  guides: Guide[];
  notes: Note[];
  /** The warnings, in file order. Fatal issues are thrown instead. */
  issues: WritingIssue[];
}

/** One printed line per issue: `writing: ...` (functional-spec W1 step 6). */
export function formatIssue(issue: WritingIssue): string {
  if (issue.severity === 'warning') {
    const line = issue.line === undefined ? '' : ` (line ${issue.line})`;
    return `writing: ${issue.message}${line}`;
  }
  return `writing: ${formatPlace(issue)}: ${issue.message}`;
}

/** A path relative to the working directory (the repo root), with forward slashes. */
export function repoPath(path: string): string {
  return relative(process.cwd(), resolve(path)).split(sep).join('/');
}

interface ParsedFile {
  frontMatter?: GuideFrontMatter | NoteFrontMatter;
  body: string;
  /** The file line the body starts on. */
  bodyLine: number;
  issues: WritingIssue[];
}

/**
 * Splits off and parses the front matter. The date must be written in quotes:
 * Astro's reader turns an unquoted date into a `Date`, which its schema
 * refuses, so this reader refuses it too and the two always agree
 * (security-design review fix 1).
 */
export function parseFile(file: string, text: string, kind: Kind): ParsedFile {
  const lines = normaliseText(text).split('\n');
  const issues: WritingIssue[] = [];
  const fatal = (message: string, place: { line?: number; field?: string } = {}) =>
    issues.push({ severity: 'fatal', file, ...place, message });

  const close = lines[0] === '---' ? lines.indexOf('---', 1) : -1;
  if (close === -1) {
    fatal("the file must start with front matter between two '---' lines", { line: 1 });
    return { body: lines.join('\n'), bodyLine: 1, issues };
  }
  const body = lines.slice(close + 1).join('\n');
  const bodyLine = close + 2;

  const counter = new LineCounter();
  const doc = parseDocument(lines.slice(1, close).join('\n'), { lineCounter: counter });
  const problems = [...doc.errors, ...doc.warnings];
  if (problems.length > 0) {
    for (const problem of problems) {
      const line = problem.linePos?.[0].line;
      fatal(`front matter is not valid YAML: ${problem.message.split('\n')[0] ?? ''}`, {
        ...(line === undefined ? {} : { line: line + 1 }),
      });
    }
    return { body, bodyLine, issues };
  }

  const dateNode = doc.get('date', true);
  if (isScalar(dateNode) && dateNode.type === 'PLAIN') {
    const start = dateNode.range?.[0];
    fatal(DATE_QUOTES_MESSAGE, {
      ...(start === undefined ? {} : { line: counter.linePos(start).line + 1 }),
      field: 'date',
    });
  }

  const schema = kind === 'guide' ? guideFrontMatter : noteFrontMatter;
  const result = schema.safeParse(doc.toJS() ?? {});
  if (!result.success) {
    for (const issue of result.error.issues) {
      const keys = 'keys' in issue && Array.isArray(issue.keys) ? issue.keys.map(String) : [];
      const path = [...issue.path.map(String), ...keys].join('.');
      fatal(issue.message, { field: path === '' ? '(front matter)' : path });
    }
    return { body, bodyLine, issues };
  }
  return issues.length > 0
    ? { body, bodyLine, issues }
    : { frontMatter: result.data, body, bodyLine, issues };
}

/**
 * Parses and checks one file's text (W1 step 3). Pure. Returns the piece when
 * its front matter is usable, plus every issue found, fatal or not.
 */
export function checkText(
  file: string,
  text: string,
  kind: Kind,
  terms: readonly string[],
): { piece?: Piece; issues: WritingIssue[] } {
  const parsed = parseFile(file, text, kind);
  const { frontMatter, body, bodyLine } = parsed;
  if (frontMatter === undefined) {
    return { issues: parsed.issues };
  }
  const issues = checkPiece(file, frontMatter, body, kind, terms, bodyLine);
  const base = { slug: slugOf(file), file, body };
  if (kind === 'guide' && 'workAnchor' in frontMatter) {
    const split = splitGuide(file, scanLines(body, bodyLine));
    const guide: Guide = {
      ...frontMatter,
      ...base,
      kind: 'guide',
      general: linesText(split.general),
      inThisBuild: linesText(split.inThisBuild),
    };
    return { piece: guide, issues };
  }
  const note: Note = { ...frontMatter, ...base, kind: 'note' };
  return { piece: note, issues };
}

/**
 * The `.md` files directly in a folder, by name, plus the other files it
 * skips (BR1.9). A missing folder has none; subfolders are not read.
 */
export async function listFolder(folder: string): Promise<{ pieces: string[]; skipped: string[] }> {
  let entries: Dirent[];
  try {
    entries = await readdir(folder, { withFileTypes: true });
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException).code === 'ENOENT') {
      return { pieces: [], skipped: [] };
    }
    throw cause;
  }
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort();
  return {
    pieces: files.filter((name) => name.endsWith('.md') && name !== README),
    skipped: files.filter((name) => !name.endsWith('.md') || name === README),
  };
}

function reasonOf(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}

/**
 * Loads every guide and note under `root` (W1). Throws one `WritingError`
 * when any issue is fatal, the term list's included; otherwise returns the
 * pieces and the warnings. `root` is the repo root (`process.cwd()` in the
 * build and the check script; a fixture folder in the tests).
 */
export async function loadWriting(root: string, options: LoadOptions = {}): Promise<LoadedWriting> {
  const terms = await loadTerms(options.termsFile ?? join(root, TERMS_PATH));
  const issues: WritingIssue[] = [];
  const summaries: PieceSummary[] = [];
  const guides: Guide[] = [];
  const notes: Note[] = [];

  const folders: [Kind, string][] = [
    ['guide', GUIDES_DIR],
    ['note', NOTES_DIR],
  ];
  for (const [kind, dir] of folders) {
    const folder = join(root, dir);
    let listing: { pieces: string[]; skipped: string[] };
    try {
      listing = await listFolder(folder);
    } catch (cause) {
      issues.push({
        severity: 'fatal',
        file: repoPath(folder),
        message: `cannot read the folder: ${reasonOf(cause)}`,
      });
      continue;
    }

    for (const name of listing.skipped) {
      const file = repoPath(join(folder, name));
      issues.push({
        severity: 'warning',
        file,
        message: `skipped ${file}: only .md files other than ${README} are read`,
      });
    }

    for (const name of listing.pieces) {
      const file = repoPath(join(folder, name));
      let text: string;
      try {
        text = await readFile(join(folder, name), 'utf8');
      } catch (cause) {
        issues.push({
          severity: 'fatal',
          file,
          message: `cannot read the file: ${reasonOf(cause)}`,
        });
        continue;
      }
      const { piece, issues: found } = checkText(file, text, kind, terms);
      issues.push(...found);
      if (piece?.kind === 'guide') {
        guides.push(piece);
        summaries.push({ file, slug: piece.slug, kind, workAnchor: piece.workAnchor });
      } else {
        if (piece !== undefined) {
          notes.push(piece);
        }
        summaries.push({ file, slug: slugOf(name), kind });
      }
    }
  }

  issues.push(...checkAll(summaries));
  const fatal = issues.filter((issue) => issue.severity === 'fatal');
  if (fatal.length > 0) {
    throw new WritingError(fatal);
  }
  return { guides, notes, issues };
}

/**
 * Compares the loader's slugs with the Astro collection ids (TS-12; security-
 * design review fix 2). Returns one problem per slug found on one side only.
 */
export function compareSlugs(
  loaded: Pick<LoadedWriting, 'guides' | 'notes'>,
  collections: { guides: readonly string[]; notes: readonly string[] },
): string[] {
  const problems: string[] = [];
  const pairs: [string, readonly string[], readonly string[]][] = [
    ['guides', loaded.guides.map((guide) => guide.slug), collections.guides],
    ['notes', loaded.notes.map((note) => note.slug), collections.notes],
  ];
  for (const [name, mine, theirs] of pairs) {
    for (const slug of mine.filter((id) => !theirs.includes(id))) {
      problems.push(`${name}: '${slug}' is read by the writing loader but not by the collection`);
    }
    for (const slug of theirs.filter((id) => !mine.includes(id))) {
      problems.push(`${name}: '${slug}' is in the collection but not read by the writing loader`);
    }
  }
  return problems;
}
