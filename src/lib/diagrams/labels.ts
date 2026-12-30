/**
 * The label budget (BR1.6, NFR4.3): a label longer than `max` characters is
 * cut at the last word that leaves room for the ellipsis, or cut hard when
 * one word is longer than the budget. Characters are counted in code points.
 * Pure; it never throws.
 */

export const LABEL_MAX = 22;
const ELLIPSIS = '…';

export interface FittedLabel {
  text: string;
  cut: boolean;
}

export function fitLabel(text: string, max: number = LABEL_MAX): FittedLabel {
  const chars = Array.from(text);
  if (chars.length <= max) {
    return { text, cut: false };
  }
  const room = Math.max(0, max - 1);
  const head = chars.slice(0, room + 1);
  const space = head.lastIndexOf(' ');
  const kept = space > 0 ? chars.slice(0, Math.min(space, room)) : chars.slice(0, room);
  return { text: `${kept.join('').trimEnd()}${ELLIPSIS}`, cut: true };
}
