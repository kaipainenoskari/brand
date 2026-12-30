import type { LoadedWriting } from '../writing/load.ts';
import { latest } from '../writing/order.ts';
import { WORK_ANCHORS, type WorkAnchor } from '../writing/schema.ts';
import type { Guide, Piece } from '../writing/types.ts';

/**
 * The pieces the profile README shows (u7 BR1.3, BR1.6). The README and the
 * problem list both read this one selection, so they can never pick
 * different pieces.
 */
export interface ProfilePieces {
  /** One entry per Work anchor, in `WORK_ANCHORS` order; `guide` is undefined when missing. */
  method: { anchor: WorkAnchor; guide: Guide | undefined }[];
  /** Home's latest three: `latest(guides + notes, 3)`. */
  latest: Piece[];
}

export function selectPieces(writing: LoadedWriting): ProfilePieces {
  return {
    method: WORK_ANCHORS.map((anchor) => ({
      anchor,
      guide: writing.guides.find((guide) => guide.workAnchor === anchor),
    })),
    latest: latest<Piece>([...writing.guides, ...writing.notes], 3),
  };
}
