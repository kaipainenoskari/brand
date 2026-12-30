/**
 * What is wrong with the checklist before it can be marked published (u8
 * BR6.1, BR1.5, BR1.6, BR2.4; FR8.2): the drafts it uses, a site address that
 * is not an origin, featured draft pieces, over-limit fields and a current role
 * that does not match its entry, in that order. `bun run linkedin` prints them
 * as warnings; mark published refuses on any of them. Pure.
 */

import type { LoadedBrandData } from '../brand/load.ts';
import { oneLine, siteBase } from '../text/markdown.ts';
import type { LoadedWriting } from '../writing/load.ts';
import { featured } from '../writing/order.ts';
import {
  DESCRIPTION_PART,
  NO_CURRENT_POSITION,
  TITLE_PART,
  draftProblem,
  overLimitProblem,
  pieceDraftProblem,
  roleMismatchProblem,
  siteAddressProblem,
} from './copy.ts';
import { currentEntryIndex, normaliseFieldText, type ChecklistField } from './fields.ts';
import { groupDigits } from './limits.ts';

export type ProblemKind =
  'brand-draft' | 'site-address' | 'piece-draft' | 'over-limit' | 'role-mismatch';

/** Entity ChecklistProblem. */
export interface ChecklistProblem {
  kind: ProblemKind;
  where: string;
  message: string;
}

/** The brand data paths the checklist uses; a draft anywhere else raises nothing here. */
const USED_PATHS: readonly RegExp[] = [
  /^profile\.(?:identityLine|currentRole|longBio|atSmartly|links\.site)$/,
  /^experience\.\d+\.(?:organisation|role|start|end|summary)$/,
];

function draftProblems(brand: LoadedBrandData): ChecklistProblem[] {
  return brand.drafts
    .filter((path) => USED_PATHS.some((pattern) => pattern.test(path)))
    .map((path) => ({ kind: 'brand-draft', where: path, message: draftProblem(path) }));
}

function siteProblems(brand: LoadedBrandData): ChecklistProblem[] {
  const site = brand.data.profile.links.site;
  return siteBase(site).kind === 'not-origin'
    ? [{ kind: 'site-address', where: 'profile.links.site', message: siteAddressProblem(site) }]
    : [];
}

function pieceProblems(writing: LoadedWriting): ChecklistProblem[] {
  return featured([...writing.guides, ...writing.notes])
    .filter((piece) => piece.draft)
    .map((piece) => ({
      kind: 'piece-draft',
      where: piece.file,
      message: pieceDraftProblem(piece.file),
    }));
}

/** The section alone for Headline and About; the section and its part for experience. */
function whereShown(field: ChecklistField): string {
  const section = oneLine(field.section);
  if (field.limitKind === 'experienceTitle') {
    return `${section} ${TITLE_PART}`;
  }
  return field.limitKind === 'experienceDescription' ? `${section} ${DESCRIPTION_PART}` : section;
}

function limitProblems(fields: readonly ChecklistField[]): ChecklistProblem[] {
  const problems: ChecklistProblem[] = [];
  for (const field of fields) {
    if (field.overLimit === undefined || field.length === undefined || field.limit === undefined) {
      continue;
    }
    const message = overLimitProblem(
      whereShown(field),
      groupDigits(field.length),
      groupDigits(field.limit),
      groupDigits(field.overLimit),
    );
    problems.push({ kind: 'over-limit', where: field.fieldKey, message });
  }
  return problems;
}

/** BR1.5: the current entry's role must equal the current role; no current entry is a problem too. */
function roleProblems(brand: LoadedBrandData): ChecklistProblem[] {
  const experience = brand.data.experience;
  const index = currentEntryIndex(experience);
  const entry = index === undefined ? undefined : experience[index];
  if (entry === undefined) {
    return [{ kind: 'role-mismatch', where: 'profile.currentRole', message: NO_CURRENT_POSITION }];
  }
  const currentRole = normaliseFieldText(brand.data.profile.currentRole);
  const role = normaliseFieldText(entry.role);
  if (currentRole === role) {
    return [];
  }
  const message = roleMismatchProblem(oneLine(entry.organisation), currentRole, role);
  return [{ kind: 'role-mismatch', where: `experience/${entry.id}/title`, message }];
}

/** Every problem, in BR6.1 order. */
export function findProblems(
  brand: LoadedBrandData,
  writing: LoadedWriting,
  fields: readonly ChecklistField[],
): ChecklistProblem[] {
  return [
    ...draftProblems(brand),
    ...siteProblems(brand),
    ...pieceProblems(writing),
    ...limitProblems(fields),
    ...roleProblems(brand),
  ];
}
