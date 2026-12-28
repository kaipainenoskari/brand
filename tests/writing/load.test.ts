import { readdirSync, readFileSync } from 'node:fs';
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  checkText,
  compareSlugs,
  formatIssue,
  listFolder,
  loadWriting,
  parseFile,
  type LoadedWriting,
} from '../../src/lib/writing/load.ts';
import { BOM } from '../../src/lib/writing/scan.ts';
import { DATE_QUOTES_MESSAGE } from '../../src/lib/writing/schema.ts';
import { WritingError, type WritingIssue } from '../../src/lib/writing/types.ts';

const FIXTURES = 'tests/fixtures/writing';
const termsFile = `${FIXTURES}/terms.yaml`;
const OK_GUIDES = `${FIXTURES}/ok/src/content/guides`;
const OK_NOTES = `${FIXTURES}/ok/src/content/notes`;
const BROKEN = `${FIXTURES}/broken/src/content`;

async function loadError(root: string, file = termsFile): Promise<WritingError> {
  const error = await loadWriting(root, { termsFile: file }).catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(WritingError);
  return error as WritingError;
}

const messages = (loaded: LoadedWriting) => loaded.issues.map((issue) => formatIssue(issue));

describe('loadWriting on the ok fixture folder (W1)', () => {
  it('loads two guides and three notes with only the expected warnings', async () => {
    const loaded = await loadWriting(`${FIXTURES}/ok`, { termsFile });
    expect(loaded.guides.map((guide) => guide.slug)).toEqual(['agent-graph-basics', 'loop-basics']);
    expect(loaded.notes.map((note) => note.slug)).toEqual([
      'lint-rules',
      'review-findings',
      'workflows-tried',
    ]);
    expect(messages(loaded)).toEqual([
      `writing: skipped ${OK_GUIDES}/README.md: only .md files other than README.md are read`,
      `writing: AI-DLC term 'Inception' in the general part of ${OK_GUIDES}/loop-basics.md (line 12)`,
      `writing: draft at ${OK_GUIDES}/loop-basics.md`,
      `writing: skipped ${OK_NOTES}/scratch.txt: only .md files other than README.md are read`,
      `writing: draft at ${OK_NOTES}/lint-rules.md`,
    ]);
    expect(loaded.issues.every((issue) => issue.severity === 'warning')).toBe(true);
  });

  it('gives each guide its parts, its kind and its front matter with defaults', async () => {
    const { guides, notes } = await loadWriting(`${FIXTURES}/ok`, { termsFile });
    const [graph, loop] = guides;
    expect(graph).toMatchObject({
      kind: 'guide',
      file: `${OK_GUIDES}/agent-graph-basics.md`,
      workAnchor: '#agent-graph',
      featured: false,
      draft: false,
    });
    expect(graph?.inThisBuild.trim()).toBe('This part may say AI-DLC and Bolt freely.');
    expect(graph?.general).toContain('```md\n## In this build\n');
    expect(loop).toMatchObject({
      workAnchor: '#loop',
      workedStep: 'construction/u3-receipts/code-generation#1',
      draft: true,
    });
    expect(notes.find((note) => note.slug === 'workflows-tried')).toMatchObject({
      kind: 'note',
      featured: true,
      body: expect.stringContaining('### What failed') as unknown,
    });
  });
});

describe('loadWriting on a copy made at run time', () => {
  // Git may rewrite line ends on checkout, so the CRLF and BOM files are made
  // here from the ok fixtures rather than stored.
  let dir: string | undefined;

  async function copyOk(): Promise<string> {
    await mkdir('tests/.tmp', { recursive: true });
    dir = relative(process.cwd(), await mkdtemp(join('tests/.tmp', 'writing-')));
    await cp(`${FIXTURES}/ok`, dir, { recursive: true });
    return dir;
  }

  /** The loaded result as JSON with its root folder replaced, so two roots compare equal. */
  const portable = (loaded: LoadedWriting, root: string): unknown =>
    JSON.parse(JSON.stringify(loaded).replaceAll(root.split(sep).join('/'), '<root>'));

  afterEach(async () => {
    if (dir !== undefined) {
      await rm(dir, { recursive: true, force: true });
      dir = undefined;
    }
  });

  it('gives the same pieces and warnings for a CRLF file and a BOM file (BR2.7)', async () => {
    const root = await copyOk();
    const guides = join(root, 'src/content/guides');
    const crlf = readFileSync(`${OK_GUIDES}/agent-graph-basics.md`, 'utf8').replace(/\n/g, '\r\n');
    await writeFile(join(guides, 'agent-graph-basics.md'), crlf, 'utf8');
    const bom = `${BOM}${readFileSync(`${OK_GUIDES}/loop-basics.md`, 'utf8')}`;
    await writeFile(join(guides, 'loop-basics.md'), bom, 'utf8');

    const original = await loadWriting(`${FIXTURES}/ok`, { termsFile });
    const copy = await loadWriting(root, { termsFile });
    expect(readFileSync(join(guides, 'agent-graph-basics.md'), 'utf8')).toContain('\r\n');
    expect(portable(copy, root)).toEqual(portable(original, `${FIXTURES}/ok`));
  });

  it('turns a writing folder it cannot list into a fatal issue naming it', async () => {
    const root = await copyOk();
    await rm(join(root, 'src/content/notes'), { recursive: true });
    await writeFile(join(root, 'src/content/notes'), 'not a folder', 'utf8');
    const error = await loadError(root);
    const notes = `${root.split(sep).join('/')}/src/content/notes`;
    expect(error.issues).toHaveLength(1);
    expect(error.issues[0]?.file).toBe(notes);
    expect(error.issues[0]?.message).toMatch(/^cannot read the folder: /);
  });
});

describe('loadWriting on the broken fixture folder (NFR10.12)', () => {
  it('throws one error that names every broken file', async () => {
    const error = await loadError(`${FIXTURES}/broken`);
    const named = new Set(error.issues.map((issue) => issue.file));
    for (const folder of ['guides', 'notes']) {
      for (const name of readdirSync(`${BROKEN}/${folder}`)) {
        expect(named).toContain(`${BROKEN}/${folder}/${name}`);
      }
    }
    expect(error.issues.every((issue) => issue.severity === 'fatal')).toBe(true);
    expect(error.message.split('\n')[0]).toBe(`writing: ${error.issues.length} fatal issue(s):`);
  });

  it('reports the front-matter problems with their field and, for the date, the line', async () => {
    const { issues } = await loadError(`${FIXTURES}/broken`);
    const about = (name: string) => issues.filter((issue) => issue.file.endsWith(`/${name}`));
    const pick = (issue: WritingIssue) => ({
      line: issue.line,
      field: issue.field,
      message: issue.message,
    });

    expect(about('unknown-key.md').map(pick)).toEqual([
      { line: undefined, field: 'tags', message: 'Unrecognized key: "tags"' },
    ]);
    expect(about('missing-title.md').map(pick)).toEqual([
      { line: undefined, field: 'title', message: 'title is required' },
    ]);
    expect(about('unquoted-date.md').map(pick)).toEqual([
      { line: 3, field: 'date', message: DATE_QUOTES_MESSAGE },
    ]);
    expect(about('impossible-date.md').map(pick)).toEqual([
      { line: undefined, field: 'date', message: 'date is not a real calendar date' },
    ]);
    expect(about('http-source.md').map(pick)).toEqual([
      { line: undefined, field: 'sources.0.href', message: 'href must be an https:// link' },
    ]);
    expect(about('bad-anchor.md').map(pick)).toEqual([
      {
        line: undefined,
        field: 'workAnchor',
        message: "workAnchor must be one of '#agent-graph', '#loop'",
      },
    ]);
    expect(about('note-with-anchor.md').map(pick)).toEqual([
      { line: undefined, field: 'workAnchor', message: 'Unrecognized key: "workAnchor"' },
    ]);
  });

  it('reports the cross-file problems: a bad name, a shared slug and a shared anchor', async () => {
    const { issues } = await loadError(`${FIXTURES}/broken`);
    const lines = issues.map((issue) => formatIssue(issue));
    expect(lines).toContain(
      `writing: ${BROKEN}/notes/Bad_Name.md: the file name 'Bad_Name' is not kebab-case (a-z, 0-9 and single dashes)`,
    );
    expect(lines).toContain(
      `writing: ${BROKEN}/notes/same-slug.md: the slug 'same-slug' is also used by ${BROKEN}/guides/same-slug.md`,
    );
    expect(lines).toContain(
      `writing: ${BROKEN}/guides/loop-without-step.md workAnchor: workAnchor '#loop' is also used by ${BROKEN}/guides/bad-worked-step.md`,
    );
  });
});

describe('loadWriting: folders and the term list (BR1.9, BR2.6)', () => {
  it('gives zero pieces and no issue for a root with no writing folders', async () => {
    expect(await loadWriting(`${FIXTURES}/no-such-root`, { termsFile })).toEqual({
      guides: [],
      notes: [],
      issues: [],
    });
  });

  it('is fatal when the term list cannot be read, before any piece is read', async () => {
    const error = await loadError(`${FIXTURES}/ok`, `${FIXTURES}/missing-terms.yaml`);
    expect(error.issues).toHaveLength(1);
    expect(error.issues[0]?.message).toMatch(/^cannot read the term list: /);
  });

  it('is fatal when the term list has a duplicate', async () => {
    const error = await loadError(`${FIXTURES}/ok`, `${FIXTURES}/terms-duplicate.yaml`);
    expect(error.issues.map((issue) => issue.field)).toEqual(['terms.3']);
  });

  it('defaults the term list to the root src/data/aidlc-terms.yaml', async () => {
    const error = await loadWriting(`${FIXTURES}/ok`).catch((caught: unknown) => caught);
    expect(String(error)).toMatch(/aidlc-terms\.yaml: cannot read the term list/);
  });

  it('lists only .md files that are not README.md, sorted, and skips subfolders', async () => {
    expect(await listFolder(OK_NOTES)).toEqual({
      pieces: ['lint-rules.md', 'review-findings.md', 'workflows-tried.md'],
      skipped: ['scratch.txt'],
    });
    expect(await listFolder(`${FIXTURES}/ok/src/content`)).toEqual({ pieces: [], skipped: [] });
  });
});

describe('parseFile and checkText', () => {
  const FILE = 'src/content/notes/x.md';

  it('is fatal without front matter or without its closing line', () => {
    expect(parseFile(FILE, 'Just text.', 'note').issues).toEqual([
      {
        severity: 'fatal',
        file: FILE,
        line: 1,
        message: "the file must start with front matter between two '---' lines",
      },
    ]);
    expect(parseFile(FILE, '---\ntitle: x\n', 'note').issues).toHaveLength(1);
  });

  it('is fatal on YAML a reader would not agree on: a duplicate key, naming its line', () => {
    const { issues } = parseFile(FILE, '---\ntitle: a\ntitle: b\n---\nBody.\n', 'note');
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ line: 3 });
    expect(issues[0]?.message).toMatch(/^front matter is not valid YAML: /);
  });

  it('reports the body line after the front matter', () => {
    const parsed = parseFile(
      FILE,
      "---\ntitle: a\ndate: '2026-01-01'\ngist: g\n---\nBody\n",
      'note',
    );
    expect(parsed.bodyLine).toBe(6);
    expect(parsed.body).toBe('Body\n');
    expect(parsed.frontMatter).toMatchObject({ title: 'a', draft: false });
  });

  it('returns no piece when the front matter fails, and a piece with its warnings otherwise', () => {
    expect(checkText(FILE, '---\ntitle: a\n---\nB', 'note', []).piece).toBeUndefined();
    const ok = checkText(FILE, "---\ntitle: a\ndate: '2026-01-01'\ngist: g\n---\nB", 'note', []);
    expect(ok.piece).toMatchObject({ kind: 'note', slug: 'x', body: 'B' });
    expect(ok.issues.map((issue) => issue.message)).toEqual([`no sources in ${FILE}`]);
  });
});

describe('compareSlugs (TS-12)', () => {
  const loaded = {
    guides: [{ slug: 'loops' }, { slug: 'agent-graphs' }],
    notes: [{ slug: 'a' }],
  } as unknown as LoadedWriting;

  it('passes when the loader and the collections agree', () => {
    expect(compareSlugs(loaded, { guides: ['agent-graphs', 'loops'], notes: ['a'] })).toEqual([]);
  });

  it('names a slug found on one side only', () => {
    expect(compareSlugs(loaded, { guides: ['loops'], notes: ['a', 'b'] })).toEqual([
      "guides: 'agent-graphs' is read by the writing loader but not by the collection",
      "notes: 'b' is in the collection but not read by the writing loader",
    ]);
  });
});

describe('formatIssue', () => {
  it('prints a fatal issue with its place and a warning with its line', () => {
    expect(
      formatIssue({ severity: 'fatal', file: 'a.md', line: 3, field: 'date', message: 'm' }),
    ).toBe('writing: a.md:3 date: m');
    expect(formatIssue({ severity: 'warning', file: 'a.md', message: 'draft at a.md' })).toBe(
      'writing: draft at a.md',
    );
  });
});
