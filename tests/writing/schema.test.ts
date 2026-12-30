import { describe, expect, it } from 'vitest';
import * as copy from '../../src/lib/site/copy.ts';
import {
  GUIDES_DIR,
  NOTES_DIR,
  TERMS_PATH,
  WRITING_GLOB,
  isSlug,
  slugOf,
} from '../../src/lib/writing/paths.ts';
import {
  DATE_QUOTES_MESSAGE,
  METHOD_TITLES,
  WORK_ANCHORS,
  guideFrontMatter,
  isRealDate,
  noteFrontMatter,
} from '../../src/lib/writing/schema.ts';

const note = {
  title: 'A note',
  date: '2026-11-01',
  gist: 'One line.',
  sources: [{ label: 'A talk', href: 'https://example.com/talk', note: 'talk by someone' }],
};
const guide = { ...note, title: 'A guide', workAnchor: '#loop', workedStep: 'inception/x#1' };

/** The messages of a failed parse, each prefixed with its field path. */
function problems(result: { success: boolean; error?: { issues: readonly Issue[] } }): string[] {
  return (result.error?.issues ?? []).map(
    (issue) => `${issue.path.map(String).join('.')}: ${issue.message}`,
  );
}
interface Issue {
  path: readonly PropertyKey[];
  message: string;
}

describe('front-matter schemas (BR1.1, BR1.2, BR1.5)', () => {
  it('accepts a valid note and a valid guide, with featured and draft defaulting to false', () => {
    const parsedNote = noteFrontMatter.parse(note);
    expect(parsedNote).toEqual({ ...note, featured: false, draft: false });
    const parsedGuide = guideFrontMatter.parse({ ...guide, draft: true });
    expect(parsedGuide.workAnchor).toBe('#loop');
    expect(parsedGuide.draft).toBe(true);
    expect(noteFrontMatter.parse({ ...note, sources: undefined }).sources).toBeUndefined();
  });

  it('refuses an unknown key, and refuses kind, which the folder sets', () => {
    const unknown = problems(noteFrontMatter.safeParse({ ...note, tags: ['x'] }));
    expect(unknown).toHaveLength(1);
    expect(unknown[0]).toMatch(/tags/);
    expect(problems(guideFrontMatter.safeParse({ ...guide, kind: 'guide' }))[0]).toMatch(/kind/);
  });

  it('refuses workAnchor and workedStep on a note', () => {
    const found = problems(noteFrontMatter.safeParse({ ...note, workAnchor: '#loop' }));
    expect(found).toHaveLength(1);
    expect(found[0]).toMatch(/workAnchor/);
    expect(problems(noteFrontMatter.safeParse({ ...note, workedStep: 'a/b#1' }))[0]).toMatch(
      /workedStep/,
    );
  });

  it('refuses an unquoted date, which YAML gives as a Date, asking for quotes', () => {
    expect(problems(noteFrontMatter.safeParse({ ...note, date: new Date('2026-11-01') }))).toEqual([
      `date: ${DATE_QUOTES_MESSAGE}`,
    ]);
  });

  it('refuses an impossible date and a badly shaped one', () => {
    expect(problems(noteFrontMatter.safeParse({ ...note, date: '2026-02-30' }))).toEqual([
      'date: date is not a real calendar date',
    ]);
    expect(problems(noteFrontMatter.safeParse({ ...note, date: '1 Nov 2026' }))[0]).toBe(
      "date: must be a date written as 'YYYY-MM-DD'",
    );
    expect(isRealDate('2028-02-29')).toBe(true);
    expect(isRealDate('2026-13-01')).toBe(false);
  });

  it('requires title, date and gist, and refuses blank ones', () => {
    expect(
      problems(noteFrontMatter.safeParse({ ...note, title: undefined, date: undefined })),
    ).toEqual(['title: title is required', 'date: date is required']);
    expect(problems(noteFrontMatter.safeParse({ ...note, gist: '   ' }))).toEqual([
      'gist: gist must not be empty',
    ]);
  });

  it('refuses a source link that is not https://', () => {
    expect(
      problems(
        noteFrontMatter.safeParse({ ...note, sources: [{ label: 'x', href: 'http://a.b' }] }),
      ),
    ).toEqual(['sources.0.href: href must be an https:// link']);
    expect(
      problems(noteFrontMatter.safeParse({ ...note, sources: [{ label: 'x', href: 'nope' }] })),
    ).toEqual(['sources.0.href: href must be an https:// link']);
  });

  it('refuses a gist over 200 characters or over two lines', () => {
    expect(problems(noteFrontMatter.safeParse({ ...note, gist: 'x'.repeat(201) }))).toEqual([
      'gist: gist must be at most 200 characters',
    ]);
    expect(noteFrontMatter.safeParse({ ...note, gist: 'x'.repeat(200) }).success).toBe(true);
    expect(problems(noteFrontMatter.safeParse({ ...note, gist: 'one\ntwo' }))).toEqual([
      'gist: gist must be one line',
    ]);
  });

  it('refuses a guide with no workAnchor or another anchor', () => {
    expect(problems(guideFrontMatter.safeParse({ ...guide, workAnchor: undefined }))).toEqual([
      'workAnchor: workAnchor is required',
    ]);
    expect(problems(guideFrontMatter.safeParse({ ...guide, workAnchor: '#work' }))).toEqual([
      "workAnchor: workAnchor must be one of '#agent-graph', '#loop'",
    ]);
  });
});

describe('shared paths (security-design review fix 2)', () => {
  it('names the two folders, the term list and the glob that skips README.md', () => {
    expect(GUIDES_DIR).toBe('src/content/guides');
    expect(NOTES_DIR).toBe('src/content/notes');
    expect(TERMS_PATH).toBe('src/data/aidlc-terms.yaml');
    expect(WRITING_GLOB).toEqual(['*.md', '!README.md']);
  });

  it('takes the slug from the file name, with or without a folder', () => {
    expect(slugOf('agent-graphs.md')).toBe('agent-graphs');
    expect(slugOf('src/content/notes/code-review-with-ai.md')).toBe('code-review-with-ai');
    expect(slugOf('src\\content\\guides\\loops.md')).toBe('loops');
    expect(slugOf('loops')).toBe('loops');
  });

  it('keeps a bad name as it is, for isSlug to refuse', () => {
    expect(slugOf('Bad_Name.md')).toBe('Bad_Name');
    expect(isSlug(slugOf('Bad_Name.md'))).toBe(false);
    expect(isSlug('two--dashes')).toBe(false);
    expect(isSlug('-leading')).toBe(false);
    expect(isSlug('agent-graphs-2')).toBe(true);
  });
});

describe('METHOD_TITLES (u7 BR1.12)', () => {
  it('has one title per Work anchor, in WORK_ANCHORS order', () => {
    expect(Object.keys(METHOD_TITLES)).toEqual([...WORK_ANCHORS]);
  });

  it('holds exactly the titles Home and the README show', () => {
    expect(Object.values(METHOD_TITLES)).toEqual(['Agent graph', 'Loop']);
    expect(METHOD_TITLES['#agent-graph']).toBe('Agent graph');
    expect(METHOD_TITLES['#loop']).toBe('Loop');
  });

  it('is the same object the site copy re-exports', () => {
    expect(copy.METHOD_TITLES).toBe(METHOD_TITLES);
  });
});
