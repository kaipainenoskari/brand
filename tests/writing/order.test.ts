import { describe, expect, it } from 'vitest';
import { featured, guidesPage, latest, order } from '../../src/lib/writing/order.ts';

interface Item {
  kind: 'guide' | 'note';
  date: string;
  title: string;
  featured: boolean;
}

const item = (kind: Item['kind'], date: string, title: string, isFeatured = false): Item => ({
  kind,
  date,
  title,
  featured: isFeatured,
});

const titles = (items: readonly Item[]) => items.map((piece) => piece.title);

const pieces: readonly Item[] = Object.freeze([
  item('note', '2026-10-01', 'Old note', true),
  item('note', '2026-12-01', 'b note'),
  item('guide', '2026-11-01', 'Loops'),
  item('note', '2026-12-01', 'A note', true),
  item('guide', '2026-12-01', 'Agent graphs', true),
]);

describe('order (BR3.1)', () => {
  it('lists newest first', () => {
    expect(titles(order([pieces[0] as Item, pieces[2] as Item]))).toEqual(['Loops', 'Old note']);
  });

  it('on the same date puts guides before notes, then title by code unit, not locale', () => {
    expect(titles(order(pieces))).toEqual([
      'Agent graphs',
      'A note',
      'b note',
      'Loops',
      'Old note',
    ]);
  });

  it('never changes the array it is given', () => {
    const before = titles(pieces);
    order(pieces);
    guidesPage(pieces);
    latest(pieces);
    featured(pieces);
    expect(titles(pieces)).toEqual(before);
  });
});

describe('the lists', () => {
  it('Guides page: every guide first, then every note (BR3.2)', () => {
    expect(titles(guidesPage(pieces))).toEqual([
      'Agent graphs',
      'Loops',
      'A note',
      'b note',
      'Old note',
    ]);
  });

  it('latest(3) takes the first three of the combined order (BR3.3)', () => {
    expect(titles(latest(pieces, 3))).toEqual(['Agent graphs', 'A note', 'b note']);
    expect(titles(latest(pieces))).toEqual(['Agent graphs', 'A note', 'b note']);
  });

  it('latest(3) with two pieces returns both, and a negative count returns none', () => {
    expect(titles(latest(pieces.slice(0, 2), 3))).toEqual(['b note', 'Old note']);
    expect(latest(pieces, -1)).toEqual([]);
    expect(latest([], 3)).toEqual([]);
  });

  it('featured keeps the BR3.1 order (BR3.4)', () => {
    expect(titles(featured(pieces))).toEqual(['Agent graphs', 'A note', 'Old note']);
    expect(featured(pieces.slice(1, 3))).toEqual([]);
  });
});
