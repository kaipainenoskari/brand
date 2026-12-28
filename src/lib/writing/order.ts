import type { Kind } from './types.ts';

/**
 * The lists the site and the profiles use (u4 BR3.1 to BR3.4; FR3.3, FR5.3;
 * security-design contract 4). Every function is pure and stable, and never
 * changes the array it is given. Drafts are listed like any piece (Q3 A).
 */

/** What ordering needs of a piece; `Guide` and `Note` both fit. */
export interface Orderable {
  kind: Kind;
  /** `YYYY-MM-DD`, so text order is date order. */
  date: string;
  title: string;
  featured: boolean;
}

const KIND_RANK: Record<Kind, number> = { guide: 0, note: 1 };

/** Locale-independent text order: by UTF-16 code units. */
function compareText(a: string, b: string): number {
  if (a === b) {
    return 0;
  }
  return a < b ? -1 : 1;
}

/** BR3.1: newest date first; on the same date guides before notes, then title A to Z. */
export function compareWriting(a: Orderable, b: Orderable): number {
  return (
    compareText(b.date, a.date) ||
    KIND_RANK[a.kind] - KIND_RANK[b.kind] ||
    compareText(a.title, b.title)
  );
}

/** Every piece in BR3.1 order. */
export function order<T extends Orderable>(pieces: readonly T[]): T[] {
  return [...pieces].sort(compareWriting);
}

/** BR3.2: every guide, then every note, each group in BR3.1 order. */
export function guidesPage<T extends Orderable>(pieces: readonly T[]): T[] {
  const ordered = order(pieces);
  return [
    ...ordered.filter((piece) => piece.kind === 'guide'),
    ...ordered.filter((piece) => piece.kind === 'note'),
  ];
}

/** BR3.3: the first `count` pieces of the combined BR3.1 order (three by default). */
export function latest<T extends Orderable>(pieces: readonly T[], count = 3): T[] {
  return order(pieces).slice(0, Math.max(0, count));
}

/** BR3.4: every featured piece, in BR3.1 order. */
export function featured<T extends Orderable>(pieces: readonly T[]): T[] {
  return order(pieces).filter((piece) => piece.featured);
}
