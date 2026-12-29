import { describe, expect, it } from 'vitest';
import type { Claim } from '../../../src/lib/brand/schema.ts';
import { collected } from '../../../src/lib/site/shown.ts';
import { cardViews, latestItems, methodCards } from '../../../src/lib/site/views/home.ts';
import type { Guide, Note } from '../../../src/lib/writing/types.ts';
import { copyExport, fixtureSite } from '../fixture.ts';

const TREE =
  'https://github.com/kaipainenoskari/brand/tree/fedcba9876543210fedcba9876543210fedcba98';

describe('cardViews', () => {
  it('draws counted and summary-only cards in brand order', async () => {
    const data = await fixtureSite();
    const cards = cardViews(data);
    expect(cards.map((card) => [card.id, card.state, card.counts.length])).toEqual([
      ['ownership', 'counted', 1],
      ['trust', 'counted', 1],
      ['applied-ai', 'summary-only', 0],
      ['scaling-to-team', 'summary-only', 0],
    ]);
    expect(cards[1]?.counts[0]).toMatchObject({
      page: '/',
      key: 'review-findings',
      value: 5,
      label: 'findings',
      href: `${TREE}/tests/fixtures/record`,
    });
    expect(cards[0]?.href).toBe('/work#timeline');
    expect(collected().numbers).toHaveLength(2);
  });

  it('leaves a missing card out so the grid closes up', async () => {
    const data = await fixtureSite((input) => {
      const exported = copyExport(input.exported);
      exported.receipts = exported.receipts.filter((receipt) => receipt.key !== 'review-findings');
      return { ...input, exported };
    });
    expect(cardViews(data).map((card) => card.id)).toEqual([
      'ownership',
      'applied-ai',
      'scaling-to-team',
    ]);
  });

  it('gives Ownership three counts in key order with three keys', async () => {
    const data = await fixtureSite((input) => {
      const claims = input.brand.data.claims.map((claim): Claim =>
        claim.id === 'ownership'
          ? { ...claim, receiptKeys: ['stages-done', 'decisions', 'review-findings'] }
          : claim,
      );
      return { ...input, brand: { ...input.brand, data: { ...input.brand.data, claims } } };
    });
    const ownership = cardViews(data)[0]!;
    expect(ownership.counts.map((count) => [count.key, count.value])).toEqual([
      ['stages-done', 4],
      ['decisions', 6],
      ['review-findings', 5],
    ]);
  });
});

describe('methodCards', () => {
  it('puts the agent graph first, with the guide gists and links', async () => {
    const cards = methodCards(await fixtureSite());
    expect(cards).toEqual([
      {
        anchor: '#agent-graph',
        variant: 'agent-graph',
        title: 'Agent graph',
        gist: 'One agent directs others, and they share saved context.',
        guideHref: '/guides/graph-guide/',
        workHref: '/record#agent-graph',
      },
      expect.objectContaining({
        anchor: '#loop',
        variant: 'loop',
        title: 'Loop',
        guideHref: '/guides/loop-guide/',
      }),
    ]);
  });

  it('leaves a card out when no guide has its anchor', async () => {
    const data = await fixtureSite();
    const onlyLoop = {
      ...data,
      writing: {
        ...data.writing,
        guides: data.writing.guides.filter((guide) => guide.workAnchor === '#loop'),
      },
    };
    expect(methodCards(onlyLoop).map((card) => card.anchor)).toEqual(['#loop']);
  });
});

describe('latestItems', () => {
  function note(slug: string, date: string): Note {
    return {
      kind: 'note',
      slug,
      file: `${slug}.md`,
      body: '',
      title: slug,
      date,
      gist: 'g',
      featured: false,
      draft: false,
    };
  }

  it('lists the newest three of five pieces', async () => {
    const data = await fixtureSite();
    const notes = [note('a', '2026-12-01'), note('b', '2026-12-20'), note('c', '2026-12-05')];
    const items = latestItems({
      ...data,
      writing: { ...data.writing, notes: [...data.writing.notes, ...notes].slice(0, 5) },
    });
    expect(items.map((item) => item.title)).toHaveLength(3);
    expect(items[0]?.date).toBe('2026-12-20');
  });

  it('lists both of two pieces and marks a draft', async () => {
    const data = await fixtureSite();
    const items = latestItems({
      ...data,
      writing: { guides: [] as Guide[], notes: data.writing.notes },
    });
    expect(items.map((item) => [item.href, item.draft])).toEqual([
      ['/guides/first-note/', false],
      ['/guides/draft-note/', true],
    ]);
  });

  it('lists nothing with no pieces', async () => {
    const data = await fixtureSite();
    expect(latestItems({ ...data, writing: { guides: [], notes: [] } })).toEqual([]);
  });
});
