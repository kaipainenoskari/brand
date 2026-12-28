import { guidesPage } from '../../writing/order.ts';
import type { GuideListView, SiteData } from '../types.ts';
import { anchorVariant, pieceItem } from './home.ts';

/**
 * The Guides page view (U4 BR3.2): every guide, then every note, each in
 * BR3.1 order. A draft keeps its place and carries `draft: true`, which its
 * own page turns into noindex (BR1.4).
 */
export function guideListView(data: SiteData): GuideListView {
  const ordered = guidesPage([...data.writing.guides, ...data.writing.notes]);
  const view: GuideListView = { guides: [], notes: [] };
  for (const piece of ordered) {
    if (piece.kind === 'guide') {
      view.guides.push({ ...pieceItem(piece), variant: anchorVariant(piece.workAnchor) });
    } else {
      view.notes.push(pieceItem(piece));
    }
  }
  return view;
}
