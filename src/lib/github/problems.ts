import type { LoadedBrandData } from '../brand/load.ts';
import type { LoadedWriting } from '../writing/load.ts';
import { GUIDES_DIR } from '../writing/paths.ts';
import {
  draftProblem,
  missingGuideProblem,
  pieceDraftProblem,
  siteAddressProblem,
} from './copy.ts';
import { siteBase } from './markdown.ts';
import { selectPieces } from './pieces.ts';

/**
 * Why the profile is not ready to publish (u7 BR3.1; entities ProfileProblem).
 * The render-only command prints each as a warning; publish refuses on any.
 */

export type ProblemKind = 'brand-draft' | 'site-address' | 'piece-draft' | 'missing-guide';

export interface ProfileProblem {
  kind: ProblemKind;
  /** A brand data field path, a writing file path or the guides folder. */
  where: string;
  /** One line; printed after `profile: `. */
  message: string;
}

/** The brand data paths the README or the fields use (BR3.1). Other drafts raise nothing here. */
const USED_PATH =
  /^(?:profile\.(?:name|identityLine|currentRole|nowLine|shortBio|links\.linkedin|links\.site)|claims\.\d+\.(?:label|statement|link\.text))$/;

/**
 * The problems in a fixed order: used brand data drafts in file order (read
 * from `brand.drafts`, U2's `findDrafts` output), the site address, missing
 * method guides, then draft pieces in README order, each file once.
 */
export function findProblems(brand: LoadedBrandData, writing: LoadedWriting): ProfileProblem[] {
  const problems: ProfileProblem[] = brand.drafts
    .filter((path) => USED_PATH.test(path))
    .map((path) => ({ kind: 'brand-draft', where: path, message: draftProblem(path) }));

  const site = siteBase(brand.data.profile.links.site);
  if (site.kind === 'not-origin') {
    problems.push({
      kind: 'site-address',
      where: 'profile.links.site',
      message: siteAddressProblem(site.value),
    });
  }

  const pieces = selectPieces(writing);
  for (const { anchor, guide } of pieces.method) {
    if (guide === undefined) {
      problems.push({
        kind: 'missing-guide',
        where: GUIDES_DIR,
        message: missingGuideProblem(anchor),
      });
    }
  }

  const seen = new Set<string>();
  const shown = [...pieces.method.map((entry) => entry.guide), ...pieces.latest];
  for (const piece of shown) {
    if (piece?.draft === true && !seen.has(piece.file)) {
      seen.add(piece.file);
      problems.push({
        kind: 'piece-draft',
        where: piece.file,
        message: pieceDraftProblem(piece.file),
      });
    }
  }
  return problems;
}
