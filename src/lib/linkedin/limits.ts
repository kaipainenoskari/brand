/**
 * LinkedIn's field limits and how a length is counted and shown (u8 BR2.1 to
 * BR2.4, NFR10.24, NFR13.5, TS-U8-2). The four numbers live only here, each
 * with a note saying where it came from; a change to a limit is a one-line
 * change in `LIMITS` with its note updated in the same commit. Pure.
 */

import { overLimitMark } from './copy.ts';

export type LimitKind = 'headline' | 'about' | 'experienceTitle' | 'experienceDescription';

/** Entity FieldLimit: one measured kind, its limit and where the number came from. */
export interface FieldLimit {
  kind: LimitKind;
  limit: number;
  checked: string;
}

/** Where every limit below came from; on the U9 content review list (NFR7.7). */
const UNCONFIRMED = "third-party list, late 2025; not yet confirmed in LinkedIn's editor";

/** BR2.1: the one table of limits. */
export const LIMITS: Readonly<Record<LimitKind, FieldLimit>> = {
  headline: { kind: 'headline', limit: 220, checked: UNCONFIRMED },
  about: { kind: 'about', limit: 2600, checked: UNCONFIRMED },
  experienceTitle: { kind: 'experienceTitle', limit: 100, checked: UNCONFIRMED },
  experienceDescription: { kind: 'experienceDescription', limit: 2000, checked: UNCONFIRMED },
};

/**
 * BR2.2: the length of already trimmed, LF-only text in Unicode code points,
 * so an accented letter or an emoji outside the Basic Multilingual Plane
 * counts one, and each line break counts one.
 */
export function measure(text: string): number {
  return Array.from(text).length;
}

/**
 * BR2.3: a whole number with a comma every three digits from the right,
 * written with a digit loop and no locale API, so every machine gives the
 * same text.
 */
export function groupDigits(value: number): string {
  const digits = String(Math.trunc(Math.abs(value)));
  const sign = value < 0 ? '-' : '';
  let grouped = '';
  for (let index = 0; index < digits.length; index += 1) {
    const fromRight = digits.length - index;
    grouped += digits.charAt(index);
    if (fromRight > 1 && (fromRight - 1) % 3 === 0) {
      grouped += ',';
    }
  }
  return `${sign}${grouped}`;
}

/**
 * BR2.3, BR2.4: `<length> / <limit>`, followed by the over-limit mark when the
 * field is longer than its limit. A field exactly at its limit is not over.
 */
export function figure(length: number, limit: number): string {
  const shown = `${groupDigits(length)} / ${groupDigits(limit)}`;
  return length > limit ? `${shown}${overLimitMark(groupDigits(length - limit))}` : shown;
}
