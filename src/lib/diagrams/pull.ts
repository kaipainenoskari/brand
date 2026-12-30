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

/** On the Guides page: it starts low on the screen and is whole once its middle is here. */
const STARTS = 0.85;
const WHOLE = 0.38;
/** A drawing already high on the page when it opens still takes this much scrolling. */
const LEAST = 0.35;
const GLIDE_SECONDS = 0.2;
/** The most of the thread that comes out in a second. */
const FASTEST = 1.1;

/** From 0 to 1. A page too short to scroll shows all of it. */
export function pulledOut(place: PullPlace): number {
  if (!place.opening) {
    const { scrolled, room, screen, top, height } = place;
    const from = scrolled + top - screen * STARTS;
    const natural = scrolled + top + height / 2 - screen * WHOLE;
    const to = Math.min(room, Math.max(natural, screen * LEAST));
    return to <= Math.max(0, from) ? 1 : unitClamp((scrolled - from) / (to - from));
  }
  const way = Math.min(place.screen * 0.45, place.room);
  return way <= 0 ? 1 : unitClamp(AT_OPENING + ((1 - AT_OPENING) * place.scrolled) / way);
}

/** One frame of the thread following the page, never too fast; it lands exactly. */
export function follow(from: number, to: number, seconds: number): number {
  const most = FASTEST * seconds;
  const eased = (to - from) * (1 - Math.exp(-seconds / GLIDE_SECONDS));
  const next = from + Math.max(-most, Math.min(most, eased));
  return Math.abs(to - next) < 0.002 ? to : next;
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
