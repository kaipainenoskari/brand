import { findDrafts } from '../../brand/drafts.ts';
import { render as renderProfile } from '../../github/render.ts';
import { render as renderLinkedIn } from '../../linkedin/render.ts';
import {
  BRAND_FILE,
  draftAt,
  guidesPublished,
  NO_SOURCES,
  notesPublished,
  PHOTO_MISSING,
  PIECE_DRAFT,
} from '../copy.ts';
import type { ItemCheck, ItemProblem } from '../types.ts';
import { need } from './need.ts';

/** FR5.1: each Work section has one guide, so exactly two; more notes are fine (BR8.3). */
const GUIDES_NEEDED = 2;
const NOTES_NEEDED = 2;

/** Item 7: no draft anywhere, enough pieces, and two clean renders (u9 BR8.1 to BR8.4). */
export const draftsItem: ItemCheck = (inputs) => {
  const brand = need(inputs.brand);
  const writing = need(inputs.writing);
  const snapshot = need(inputs.snapshot);
  const problems: ItemProblem[] = [];

  const drafts = findDrafts(brand.data);
  problems.push(...drafts.map((path) => ({ place: BRAND_FILE, message: draftAt(path) })));
  if (brand.data.profile.photo === undefined) {
    problems.push({ place: BRAND_FILE, message: PHOTO_MISSING });
  }

  for (const piece of [...writing.guides, ...writing.notes]) {
    if (piece.draft) {
      problems.push({ place: piece.file, message: PIECE_DRAFT });
    }
    if ((piece.sources ?? []).length === 0) {
      problems.push({ place: piece.file, message: NO_SOURCES });
    }
  }
  const published = (pieces: readonly { draft: boolean }[]) =>
    pieces.filter((piece) => !piece.draft).length;
  const guides = published(writing.guides);
  const notes = published(writing.notes);
  if (guides !== GUIDES_NEEDED) {
    problems.push({ place: '', message: guidesPublished(guides) });
  }
  if (notes < NOTES_NEEDED) {
    problems.push({ place: '', message: notesPublished(notes) });
  }

  // The renders repeat drafts already listed, and share some problems (BR8.4).
  const rendered = [
    ...renderProfile(brand, writing).problems,
    ...renderLinkedIn(brand, writing, snapshot).problems,
  ].filter((problem) => !(problem.kind === 'brand-draft' && drafts.includes(problem.where)));
  const seen = new Set<string>();
  for (const { where, message } of rendered) {
    const key = `${where}\0${message}`;
    if (!seen.has(key)) {
      seen.add(key);
      problems.push({ place: where, message });
    }
  }
  return { problems, notes: [] };
};
