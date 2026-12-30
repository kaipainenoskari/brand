import { readFileSync } from 'node:fs';
import { parseDocument } from 'yaml';
import { describe, expect, it } from 'vitest';
import { WORKED_STEP, checkAll, checkPiece, privacyProblem } from '../../src/lib/writing/check.ts';
import { normaliseText } from '../../src/lib/writing/scan.ts';
import { guideFrontMatter, noteFrontMatter } from '../../src/lib/writing/schema.ts';
import type { Kind, WritingIssue } from '../../src/lib/writing/types.ts';

const TERMS = ['AI-DLC', 'Inception', 'Construction phase', 'Unit of work', 'Bolt', 'Bolts'];
const OK = 'tests/fixtures/writing/ok/src/content';
const BROKEN = 'tests/fixtures/writing/broken/src/content';

/**
 * Reads a fixture the simple way (front matter between the first two `---`
 * lines, parsed by YAML and the schema, which must pass) and runs checkPiece.
 * The loader's own parsing is tested in load.test.ts.
 */
function check(folder: string, kind: Kind, name: string): WritingIssue[] {
  const file = `${folder}/${kind === 'guide' ? 'guides' : 'notes'}/${name}`;
  const lines = normaliseText(readFileSync(file, 'utf8')).split('\n');
  const close = lines.indexOf('---', 1);
  const data: unknown = parseDocument(lines.slice(1, close).join('\n')).toJS();
  const frontMatter = kind === 'guide' ? guideFrontMatter.parse(data) : noteFrontMatter.parse(data);
  const body = lines.slice(close + 1).join('\n');
  return checkPiece(file, frontMatter, body, kind, TERMS, close + 2);
}

const fatal = (file: string, message: string, place: { line?: number; field?: string } = {}) => ({
  severity: 'fatal',
  file,
  ...place,
  message,
});

describe('checkPiece on the ok fixtures', () => {
  it('passes a published guide with a fenced heading, a fenced <script and a (at) email', () => {
    expect(check(OK, 'guide', 'agent-graph-basics.md')).toEqual([]);
  });

  it('warns on a draft guide and its AI-DLC term, and passes its construction step key', () => {
    const file = `${OK}/guides/loop-basics.md`;
    expect(check(OK, 'guide', 'loop-basics.md')).toEqual([
      {
        severity: 'warning',
        file,
        line: 12,
        message: `AI-DLC term 'Inception' in the general part of ${file}`,
      },
      { severity: 'warning', file, message: `draft at ${file}` },
    ]);
  });

  it('passes published notes, and only warns on a draft note with TODO: in it', () => {
    expect(check(OK, 'note', 'review-findings.md')).toEqual([]);
    expect(check(OK, 'note', 'workflows-tried.md')).toEqual([]);
    const file = `${OK}/notes/lint-rules.md`;
    expect(check(OK, 'note', 'lint-rules.md')).toEqual([
      { severity: 'warning', file, message: `draft at ${file}` },
    ]);
  });
});

describe('checkPiece on the broken fixtures (each names its file and line or field)', () => {
  const note = (name: string) => `${BROKEN}/notes/${name}`;
  const guide = (name: string) => `${BROKEN}/guides/${name}`;
  const TODO = "a published piece holds 'TODO:'; finish it or set draft: true";

  it('stops on an empty body (BR1.6)', () => {
    expect(check(BROKEN, 'note', 'empty-body.md')).toEqual([
      fatal(note('empty-body.md'), 'the body is empty'),
    ]);
  });

  it('stops on a published TODO: in the gist and the body, but not in a fence (BR1.8)', () => {
    expect(check(BROKEN, 'note', 'published-todo.md')).toEqual([
      fatal(note('published-todo.md'), TODO, { field: 'gist' }),
      fatal(note('published-todo.md'), TODO, { line: 11 }),
    ]);
  });

  it('stops on a level-1 heading, ATX or underlined (BR1.10)', () => {
    const message = "a level-1 heading; the title is the page's one h1, so start at '##'";
    expect(check(BROKEN, 'note', 'level-one-heading.md')).toEqual([
      fatal(note('level-one-heading.md'), message, { line: 9 }),
      fatal(note('level-one-heading.md'), message, { line: 13 }),
    ]);
  });

  it('stops on raw <script, but not on one in inline code (BR1.11)', () => {
    expect(check(BROKEN, 'note', 'raw-script.md')).toEqual([
      fatal(note('raw-script.md'), "raw '<script' markup; only plain Markdown is allowed", {
        line: 11,
      }),
    ]);
  });

  it('stops on a plain email, a utm_ link and a mailto: link (BR1.12)', () => {
    expect(check(BROKEN, 'note', 'plain-email.md')).toEqual([
      fatal(note('plain-email.md'), 'a plain email address; write it as name(at)domain', {
        line: 11,
      }),
    ]);
    const utm = 'a link with a utm_ tracking parameter';
    expect(check(BROKEN, 'note', 'utm-link.md')).toEqual([
      fatal(note('utm-link.md'), utm, { field: 'sources.0.href' }),
      fatal(note('utm-link.md'), utm, { line: 10 }),
    ]);
    expect(check(BROKEN, 'note', 'mailto-link.md')).toEqual([
      fatal(note('mailto-link.md'), 'a mailto: link', { line: 9 }),
    ]);
  });

  it('stops on no heading, two headings and the setext form (BR2.1)', () => {
    expect(check(BROKEN, 'guide', 'no-heading.md')).toEqual([
      fatal(guide('no-heading.md'), "found no '## In this build' heading; a guide has exactly one"),
    ]);
    expect(check(BROKEN, 'guide', 'two-headings.md')).toEqual([
      fatal(
        guide('two-headings.md'),
        "found 2 '## In this build' headings; a guide has exactly one",
        { line: 16 },
      ),
    ]);
    expect(check(BROKEN, 'guide', 'setext-heading.md')).toEqual([
      fatal(
        guide('setext-heading.md'),
        "an underlined 'In this build' heading: use '## In this build'",
        { line: 12 },
      ),
    ]);
  });

  it('stops on a worked step without #n, and on the #loop guide without one (BR2.4, BR2.5)', () => {
    expect(check(BROKEN, 'guide', 'bad-worked-step.md')).toEqual([
      fatal(
        guide('bad-worked-step.md'),
        "'inception/domain-design' is not an export step key: use <phase>/<stage>#<n> or construction/<unit>/<stage>#<n>",
        { field: 'workedStep' },
      ),
    ]);
    expect(check(BROKEN, 'guide', 'loop-without-step.md')).toEqual([
      fatal(guide('loop-without-step.md'), "the guide for '#loop' must name its worked step", {
        field: 'workedStep',
      }),
    ]);
  });
});

describe('checkPiece: single rules', () => {
  const frontMatter = noteFrontMatter.parse({
    title: 'T',
    date: '2026-11-01',
    gist: 'G',
    sources: [{ label: 'S' }],
  });
  const guideMatter = guideFrontMatter.parse({ ...frontMatter, workAnchor: '#agent-graph' });

  it('does not mistake a version pin or the word style for a problem (review fixes)', () => {
    expect(
      checkPiece('n.md', frontMatter, 'Pin node@20.11.0. Writing style = plain.', 'note', TERMS),
    ).toEqual([]);
  });

  it('still refuses a real address and a style attribute (BR1.11, BR1.12)', () => {
    const body = ['Mail a.b@example.org', '<p class="x" style="y">'].join('\n');
    const issues = checkPiece('n.md', frontMatter, body, 'note', TERMS);
    expect(issues.map((issue) => issue.line)).toEqual([1, 2]);
    expect(issues.every((issue) => issue.severity === 'fatal')).toBe(true);
  });

  it('warns when a piece has no sources (BR1.4)', () => {
    expect(checkPiece('n.md', { ...frontMatter, sources: [] }, 'Body.', 'note', TERMS)).toEqual([
      { severity: 'warning', file: 'n.md', message: 'no sources in n.md' },
    ]);
  });

  it('stops on an empty general part or an empty build part (BR1.6)', () => {
    expect(checkPiece('g.md', guideMatter, '## In this build\nB', 'guide', TERMS)).toEqual([
      fatal('g.md', "the general part before '## In this build' is empty"),
    ]);
    expect(checkPiece('g.md', guideMatter, 'A\n## In this build\n  \n', 'guide', TERMS)).toEqual([
      fatal('g.md', "the part after '## In this build' is empty"),
    ]);
  });

  it('allows a parenthesis-form email and a fenced <script, and stops on <iframe and style=', () => {
    const body = 'Mail me at a.b(at)example.com.\n```html\n<script></script>\n```';
    expect(checkPiece('n.md', frontMatter, body, 'note', TERMS)).toEqual([]);
    expect(
      checkPiece('n.md', frontMatter, '<iframe src="x">\n<p style="x">', 'note', TERMS).map(
        (issue) => issue.message,
      ),
    ).toEqual([
      "raw '<iframe' markup; only plain Markdown is allowed",
      "raw 'style=' markup; only plain Markdown is allowed",
    ]);
  });

  it('stops on a plain email in a front-matter field, naming the field', () => {
    const withEmail = { ...frontMatter, sources: [{ label: 'S', note: 'from a@b.co' }] };
    expect(checkPiece('n.md', withEmail, 'Body.', 'note', TERMS)).toEqual([
      fatal('n.md', 'a plain email address; write it as name(at)domain', {
        field: 'sources.0.note',
      }),
    ]);
  });

  it('only checks terms in the general part of a guide', () => {
    const body = 'Plain.\n## In this build\nA Bolt here is fine.';
    expect(checkPiece('g.md', guideMatter, body, 'guide', TERMS)).toEqual([]);
    expect(checkPiece('n.md', frontMatter, 'A Bolt in a note.', 'note', TERMS)).toEqual([]);
  });

  it('knows the export step key shapes', () => {
    expect(WORKED_STEP.test('construction/u3-receipts/code-generation#1')).toBe(true);
    expect(WORKED_STEP.test('inception/units-generation#12')).toBe(true);
    expect(WORKED_STEP.test('inception/domain-design')).toBe(false);
    expect(WORKED_STEP.test('inception/domain-design#0')).toBe(false);
    expect(WORKED_STEP.test('Inception/domain-design#1')).toBe(false);
    expect(privacyProblem('nothing here')).toBeUndefined();
  });
});

describe('checkAll (BR1.3, BR2.2)', () => {
  const guide = (file: string, workAnchor?: string) => ({
    file: `g/${file}.md`,
    slug: file,
    kind: 'guide' as const,
    ...(workAnchor === undefined ? {} : { workAnchor }),
  });
  const note = (file: string) => ({ file: `n/${file}.md`, slug: file, kind: 'note' as const });

  it('passes two guides on the two anchors and notes with their own slugs', () => {
    expect(
      checkAll([guide('a', '#agent-graph'), guide('b', '#loop'), note('c'), note('d')]),
    ).toEqual([]);
    expect(checkAll([note('c')])).toEqual([]);
  });

  it('stops on a slug that is not kebab-case', () => {
    expect(checkAll([note('Bad_Name')])).toEqual([
      fatal(
        'n/Bad_Name.md',
        "the file name 'Bad_Name' is not kebab-case (a-z, 0-9 and single dashes)",
      ),
    ]);
  });

  it('stops on a slug shared by a guide and a note, naming both files', () => {
    expect(checkAll([guide('x', '#agent-graph'), guide('y', '#loop'), note('x')])).toEqual([
      fatal('n/x.md', "the slug 'x' is also used by g/x.md"),
    ]);
  });

  it('stops on two guides on one anchor, and on an anchor no guide uses', () => {
    expect(checkAll([guide('a', '#loop'), guide('b', '#loop')])).toEqual([
      fatal('g/b.md', "workAnchor '#loop' is also used by g/a.md", { field: 'workAnchor' }),
      fatal(
        'g/',
        "no guide uses workAnchor '#agent-graph'; each Work section has exactly one guide",
        { field: 'workAnchor' },
      ),
    ]);
  });
});
