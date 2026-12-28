import { describe, expect, it } from 'vitest';
import { guideListView } from '../../../src/lib/site/views/guides.ts';
import { fixtureSite } from '../fixture.ts';

describe('guideListView', () => {
  it('lists guides first, then notes, each newest first', async () => {
    const view = guideListView(await fixtureSite());
    expect(view.guides.map((guide) => [guide.title, guide.variant, guide.href])).toEqual([
      ['Loops', 'loop', '/guides/loop-guide/'],
      ['Agent graphs', 'agent-graph', '/guides/graph-guide/'],
    ]);
    expect(view.notes.map((note) => [note.title, note.draft])).toEqual([
      ['First note', false],
      ['A draft note', true],
    ]);
  });

  it('gives no notes when there are none', async () => {
    const data = await fixtureSite();
    expect(guideListView({ ...data, writing: { ...data.writing, notes: [] } }).notes).toEqual([]);
  });

  it('gives no guides when there are none', async () => {
    const data = await fixtureSite();
    const view = guideListView({ ...data, writing: { ...data.writing, guides: [] } });
    expect(view.guides).toEqual([]);
    expect(view.notes).toHaveLength(2);
  });
});
