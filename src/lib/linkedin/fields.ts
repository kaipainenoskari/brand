/**
 * The checklist fields, built from brand data and the writing (u8 BR1.1 to
 * BR1.6, BR2.2, BR6.3, NFR6.15; FR1.2, FR8.1). Reads only the identity line,
 * the long bio, "At Smartly", the current role, the site address, the
 * experience entries and the featured writing: never the email. Pure.
 */

import type { LoadedBrandData } from '../brand/load.ts';
import type { ExperienceEntry } from '../brand/schema.ts';
import { siteBase } from '../text/markdown.ts';
import type { LoadedWriting } from '../writing/load.ts';
import { featured } from '../writing/order.ts';
import { pieceHref } from '../writing/paths.ts';
import { ABOUT, FEATURED, HEADLINE, PRESENT, datesText, experienceSection } from './copy.ts';
import { LIMITS, measure, type LimitKind } from './limits.ts';

/** Entity ChecklistField, without its change mark (see `RenderedField` in `render.ts`). */
export interface ChecklistField {
  fieldKey: string;
  section: string;
  text: string;
  length?: number;
  limitKind?: LimitKind;
  limit?: number;
  overLimit?: number;
}

/** CR LF becomes LF, then spaces at both ends are dropped (BR1.2, BR1.3). */
export function normaliseFieldText(text: string): string {
  return text.replace(/\r\n/g, '\n').trim();
}

/** BR1.5: the current position is the first entry in file order with no end. */
export function currentEntryIndex(experience: readonly ExperienceEntry[]): number | undefined {
  const index = experience.findIndex((entry) => entry.end === undefined);
  return index === -1 ? undefined : index;
}

function measured(
  fieldKey: string,
  section: string,
  text: string,
  limitKind: LimitKind,
): ChecklistField {
  const length = measure(text);
  const limit = LIMITS[limitKind].limit;
  const field: ChecklistField = { fieldKey, section, text, length, limitKind, limit };
  return length > limit ? { ...field, overLimit: length - limit } : field;
}

function experienceFields(entry: ExperienceEntry, title: string): ChecklistField[] {
  const key = `experience/${entry.id}`;
  const section = experienceSection(entry.organisation);
  const dates = datesText(entry.start, entry.end ?? PRESENT);
  return [
    measured(`${key}/title`, section, normaliseFieldText(title), 'experienceTitle'),
    { fieldKey: `${key}/company`, section, text: normaliseFieldText(entry.organisation) },
    { fieldKey: `${key}/dates`, section, text: dates },
    measured(
      `${key}/description`,
      section,
      normaliseFieldText(entry.summary),
      'experienceDescription',
    ),
  ];
}

/** BR1.6: the site line, then one URL per featured piece in `featured()` order. */
function featuredText(site: string, writing: LoadedWriting): string {
  const pieces = featured([...writing.guides, ...writing.notes]);
  const base = siteBase(site);
  const lines =
    base.kind === 'origin'
      ? [base.origin, ...pieces.map((piece) => `${base.origin}${pieceHref(piece.slug)}`)]
      : [site, ...pieces.map((piece) => pieceHref(piece.slug))];
  return lines.join('\n');
}

/** Every field in BR1.1 order: headline, about, four per experience entry, featured. */
export function buildFields(brand: LoadedBrandData, writing: LoadedWriting): ChecklistField[] {
  const profile = brand.data.profile;
  const experience = brand.data.experience;
  const current = currentEntryIndex(experience);
  const about = `${normaliseFieldText(profile.longBio)}\n\n${normaliseFieldText(profile.atSmartly)}`;
  return [
    measured('headline', HEADLINE, normaliseFieldText(profile.identityLine), 'headline'),
    measured('about', ABOUT, about, 'about'),
    ...experience.flatMap((entry, index) =>
      experienceFields(entry, index === current ? profile.currentRole : entry.role),
    ),
    { fieldKey: 'featured', section: FEATURED, text: featuredText(profile.links.site, writing) },
  ];
}
