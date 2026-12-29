import { unitClamp } from './vec.ts';

/** How much of a drawing's thread is out as the page scrolls (reading pages design). Pure. */

export interface PullPlace {
  /** True on the guide's own page, where the drawing opens the page. */
  opening: boolean;
  /** How far the page is scrolled, and how far it can be. */
  scrolled: number;
  room: number;
  screen: number;
  /** The drawing's place on the screen. */
  top: number;
  height: number;
}

/** The thread stands at the found problem when a guide opens. */
export const AT_OPENING = 0.42;

/** From 0 to 1. A page too short to scroll shows all of it. */
export function pulledOut(place: PullPlace): number {
  if (!place.opening) return unitClamp((place.screen - place.top) / (place.height * 1.25 || 1));
  const way = Math.min(place.screen * 0.45, place.room);
  return way <= 0 ? 1 : unitClamp(AT_OPENING + ((1 - AT_OPENING) * place.scrolled) / way);
}

/** How much of each piece is out when `out` of the whole thread is. */
export function drawn(lengths: readonly number[], out: number): number[] {
  let left = out * lengths.reduce((sum, length) => sum + length, 0);
  return lengths.map((length) => {
    const here = Math.min(length, Math.max(0, left));
    left -= length;
    return here;
  });
}
