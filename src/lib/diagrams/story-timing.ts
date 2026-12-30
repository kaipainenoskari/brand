import { CURL_POINTS, type Curl, type Thread } from './thread.ts';
import { mix, unitClamp } from './vec.ts';

/**
 * When things happen in the scroll story, as progress from 0 to 1 (home loop
 * story design). The words live in src/data/home-story.yaml; this file only
 * holds their times. Pure.
 */

export type ChapterName = 'opening' | 'write' | 'found' | 'again' | 'passed' | 'onward' | 'whole';

/** Each chapter's first and last moment, in order. */
export const CHAPTERS: Readonly<Record<ChapterName, readonly [number, number]>> = {
  opening: [-1, 0.094],
  write: [0.095, 0.214],
  found: [0.215, 0.346],
  again: [0.347, 0.489],
  passed: [0.49, 0.624],
  onward: [0.625, 0.884],
  whole: [0.885, 2],
};
/** Short, and one chapter starts as the last one ends, so there is always something to read. */
export const CHAPTER_FADE = 0.012;

/** With reduced motion the story stands still at these moments, one per chapter. */
export const STILLS: readonly number[] = [0, 0.17, 0.29, 0.42, 0.56, 0.7, 1];
/** From here on the visitor can explore the whole thread. */
export const EXPLORE_FROM = 0.915;

/** How visible something with this first and last moment is. */
export function presence(
  window: readonly [number, number],
  progress: number,
  fade: number,
): number {
  return Math.min(
    unitClamp((progress - window[0]) / fade),
    unitClamp((window[1] - progress) / fade),
  );
}

/** The moment a chapter is fully in view: where a focused link scrolls to. */
export function chapterMoment(name: ChapterName): number {
  return STILLS[Object.keys(CHAPTERS).indexOf(name)] ?? 1;
}

export function nearestStill(progress: number): number {
  return STILLS.reduce((best, still) =>
    Math.abs(still - progress) < Math.abs(best - progress) ? still : best,
  );
}

type Checks = readonly [Curl, Curl, Curl];

/** The three checks the story follows; the content file is refused unless they are there. */
export function storyChecks(thread: Thread, focus: number): Checks {
  const [first, second, third] = thread.curls.filter((curl) => curl.step === focus);
  if (first === undefined || second === undefined || third === undefined) {
    throw new Error('the story needs a step with three checks');
  }
  return [first, second, third];
}

/** How far along the thread the light has come, as a list of `[progress, point]`. */
export function lightStops(thread: Thread, focus: number): [number, number][] {
  const [first, second, third] = storyChecks(thread, focus);
  const end = thread.points.length - 1;
  const stops: [number, number][] = [
    [0, first.from + 12],
    [0.09, first.from + 18],
    [0.2, first.at + 1],
    [0.27, first.at + 22],
    [0.36, second.at],
    [0.42, second.at + 22],
    [0.52, third.at],
    [0.58, third.to + 4],
    [0.73, third.to + 5 * CURL_POINTS],
    [0.9, end],
    [1, end],
  ];
  return stops.map(([progress, point]) => [progress, Math.min(point, end)]);
}

export function lightAt(stops: readonly (readonly [number, number])[], progress: number): number {
  for (let index = 1; index < stops.length; index += 1) {
    const a = stops[index - 1];
    const b = stops[index];
    if (a !== undefined && b !== undefined && progress <= b[0]) {
      return mix(a[1], b[1], unitClamp((progress - a[0]) / (b[0] - a[0])));
    }
  }
  return stops.at(-1)?.[1] ?? 0;
}

export type TagName = 'write' | 'check' | 'problem' | 'fix' | 'again' | 'passed';

/** The small words on the thread: where each one points and when it shows. */
export function storyTags(
  thread: Thread,
  focus: number,
): { name: TagName; point: number; window: readonly [number, number] }[] {
  const [first, second, third] = storyChecks(thread, focus);
  return [
    { name: 'write', point: first.from + Math.round(CURL_POINTS * 0.24), window: [0.115, 0.225] },
    { name: 'check', point: first.at, window: [0.15, 0.235] },
    { name: 'problem', point: first.at, window: [0.24, 0.33] },
    { name: 'fix', point: first.from + Math.round(CURL_POINTS * 0.8), window: [0.27, 0.345] },
    { name: 'again', point: second.at, window: [0.365, 0.46] },
    { name: 'passed', point: third.at, window: [0.51, 0.6] },
  ];
}

/** How strongly the neighbouring curls are held back, so the one step reads clearly. */
export function hush(progress: number): number {
  return 0.66 * Math.min(unitClamp((progress - 0.03) / 0.09), unitClamp((0.68 - progress) / 0.08));
}
