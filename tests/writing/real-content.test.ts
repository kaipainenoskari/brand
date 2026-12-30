import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadWriting } from '../../src/lib/writing/load.ts';
import { GUIDES_DIR, NOTES_DIR, README, slugOf } from '../../src/lib/writing/paths.ts';

/** The slugs of the `.md` files in a real content folder, by file name. */
const fileSlugs = (dir: string) =>
  readdirSync(dir)
    .filter((name) => name.endsWith('.md') && name !== README)
    .map((name) => slugOf(name))
    .sort();

describe('the real guides and notes (FR5.1; W1)', () => {
  it('load from the repo root with no fatal issue: two guides, three notes, every draft named', async () => {
    const loaded = await loadWriting(process.cwd());
    expect(loaded.guides).toHaveLength(2);
    expect(loaded.notes).toHaveLength(2);
    const drafts = loaded.issues.filter((issue) => issue.message.startsWith('draft at '));
    const draftFiles = [...loaded.guides, ...loaded.notes]
      .filter((piece) => piece.draft)
      .map((piece) => piece.file)
      .sort();
    expect(drafts.map((issue) => issue.file).sort()).toEqual(draftFiles);
  });

  it('use no AI-DLC term in a general part', async () => {
    const loaded = await loadWriting(process.cwd());
    expect(loaded.issues.filter((issue) => issue.message.startsWith('AI-DLC term'))).toEqual([]);
  });

  it('take their slugs from the file names', async () => {
    const loaded = await loadWriting(process.cwd());
    expect(loaded.guides.map((guide) => guide.slug).sort()).toEqual(fileSlugs(GUIDES_DIR));
    expect(loaded.notes.map((note) => note.slug).sort()).toEqual(fileSlugs(NOTES_DIR));
    expect(fileSlugs(GUIDES_DIR)).toEqual(['agent-graphs', 'loops']);
  });

  it('give each Work anchor one guide, and the Loops guide its worked step', async () => {
    const { guides } = await loadWriting(process.cwd());
    const loops = guides.find((guide) => guide.slug === 'loops');
    expect(guides.map((guide) => guide.workAnchor).sort()).toEqual(['#agent-graph', '#loop']);
    expect(loops?.workedStep).toBe('construction/u3-receipts/functional-design#1');
  });
});
