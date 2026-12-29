import type { ShownNumber } from '../../receipts/proof.ts';
import { receiptState } from '../../receipts/state.ts';
import { latest } from '../../writing/order.ts';
import { pieceHref } from '../../writing/paths.ts';
import { METHOD_TITLES, WORK_ANCHORS } from '../../writing/schema.ts';
import type { Guide, Note } from '../../writing/types.ts';
import { shown } from '../shown.ts';
import type { CardView, MethodCardView, MethodVariant, PieceItem, SiteData } from '../types.ts';

/**
 * The Home views (W2 Home; BR2.6, BR5.1 to BR5.3). Pure apart from recording
 * each number with `shown()`. A missing guide's warning is printed once by
 * the site data (`sectionWarnings`), not here.
 */

export const HOME_PAGE = '/';

/** `#agent-graph` gives `agent-graph`. */
export function anchorVariant(anchor: Guide['workAnchor']): MethodVariant {
  return anchor === '#agent-graph' ? 'agent-graph' : 'loop';
}

export { pieceHref };

/** BR2.6, BR5.1: one card per drawn claim, in brand order; a missing claim is left out. */
export function cardViews(data: SiteData, page: string = HOME_PAGE): CardView[] {
  const cards: CardView[] = [];
  for (const claim of data.brand.data.claims) {
    const { state, receipts } = receiptState(claim, data.exported.receipts);
    if (state === 'missing') {
      continue;
    }
    cards.push({
      id: claim.id,
      label: claim.label,
      statement: claim.statement,
      summary: claim.summary,
      state,
      counts: receipts
        .map((receipt) => shown(page, { kind: 'receipt', key: receipt.key }, receipt.unit))
        .filter((number): number is ShownNumber => number !== undefined),
      href: claim.link.href,
      linkText: claim.link.text,
    });
  }
  return cards;
}

/** BR5.2: one card per anchor that has a guide, agent graph first. */
export function methodCards(data: SiteData): MethodCardView[] {
  const cards: MethodCardView[] = [];
  for (const anchor of WORK_ANCHORS) {
    const guide = data.writing.guides.find((candidate) => candidate.workAnchor === anchor);
    if (guide !== undefined) {
      cards.push({
        anchor,
        variant: anchorVariant(anchor),
        title: METHOD_TITLES[anchor],
        gist: guide.gist,
        guideHref: pieceHref(guide.slug),
        workHref: `/record${anchor}`,
      });
    }
  }
  return cards;
}

export function pieceItem(piece: Guide | Note): PieceItem {
  return {
    kind: piece.kind,
    title: piece.title,
    date: piece.date,
    gist: piece.gist,
    href: pieceHref(piece.slug),
    draft: piece.draft,
  };
}

/** BR5.3: the latest three guides and notes together, newest first. */
export function latestItems(data: SiteData, count = 3): PieceItem[] {
  return latest([...data.writing.guides, ...data.writing.notes], count).map(pieceItem);
}
