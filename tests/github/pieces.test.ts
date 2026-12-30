import { describe, expect, it } from 'vitest';
import { selectPieces } from '../../src/lib/github/pieces.ts';
import { latestItems } from '../../src/lib/site/views/home.ts';
import type { SiteData } from '../../src/lib/site/types.ts';
import { loadWritingFixture, withoutLoopGuide } from './fixtures.ts';

describe('selectPieces (BR1.3, BR1.6)', () => {
  it('picks both method guides, agent graph first', async () => {
    const { method } = selectPieces(await loadWritingFixture('full'));
    expect(method.map((entry) => entry.anchor)).toEqual(['#agent-graph', '#loop']);
    expect(method.map((entry) => entry.guide?.slug)).toEqual(['agent-graphs', 'loops']);
  });

  it("picks the same latest three as Home's latestItems, slug for slug", async () => {
    const writing = await loadWritingFixture('full');
    const home = latestItems({ writing } as unknown as SiteData);
    const { latest } = selectPieces(writing);
    expect(latest.map((piece) => `/guides/${piece.slug}/`)).toEqual(home.map((item) => item.href));
    expect(latest.map((piece) => piece.slug)).toEqual(['code-review', 'loops', 'lint-rules']);
  });

  it('gives guide: undefined when the loop guide is missing', async () => {
    const { method } = selectPieces(withoutLoopGuide(await loadWritingFixture('full')));
    expect(method[0]?.guide?.slug).toBe('agent-graphs');
    expect(method[1]).toEqual({ anchor: '#loop', guide: undefined });
  });

  it('lists two pieces when there are only two', async () => {
    const { latest, method } = selectPieces(await loadWritingFixture('two-pieces'));
    expect(latest.map((piece) => piece.slug)).toEqual(['second-note', 'first-note']);
    expect(method.every((entry) => entry.guide === undefined)).toBe(true);
  });

  it('lists none when there are no pieces', async () => {
    expect(selectPieces(await loadWritingFixture('empty')).latest).toEqual([]);
  });
});
