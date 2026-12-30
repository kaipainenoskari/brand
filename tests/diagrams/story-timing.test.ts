import { describe, expect, it } from 'vitest';
import {
  chapterMoment,
  CHAPTER_FADE,
  CHAPTERS,
  EXPLORE_FROM,
  hush,
  lightAt,
  lightStops,
  nearestStill,
  presence,
  STILLS,
  storyChecks,
  storyTags,
  type ChapterName,
} from '../../src/lib/diagrams/story-timing.ts';
import { buildThread } from '../../src/lib/diagrams/thread.ts';
import { FOCUS, STEPS } from './thread-steps.ts';

const thread = buildThread(STEPS);
const names = Object.keys(CHAPTERS) as ChapterName[];

describe('the chapters', () => {
  it('follow each other and never share a moment', () => {
    names.slice(1).forEach((name, index) => {
      expect(CHAPTERS[name][0]).toBeGreaterThan(CHAPTERS[names[index]!][1]);
    });
  });

  it('are each fully in view at their own still, and alone', () => {
    expect(STILLS).toHaveLength(names.length);
    for (const name of names) {
      const seen = names.map((other) =>
        presence(CHAPTERS[other], chapterMoment(name), CHAPTER_FADE),
      );
      expect(seen).toEqual(names.map((other) => (other === name ? 1 : 0)));
    }
  });

  it('leave no stretch without text, only a short change from one to the next', () => {
    let faint = 0;
    for (let at = 0; at <= 1000; at += 1) {
      const seen = names.map((name) => presence(CHAPTERS[name], at / 1000, CHAPTER_FADE));
      faint = Math.max(...seen) < 0.5 ? faint + 1 : 0;
      expect(faint).toBeLessThan(15);
    }
  });

  it('jump to the nearest still when motion is reduced', () => {
    expect(nearestStill(0.05)).toBe(0);
    expect(nearestStill(0.3)).toBe(0.29);
    expect(nearestStill(0.99)).toBe(1);
  });

  it('end with the whole thread open to explore', () => {
    expect(EXPLORE_FROM).toBeGreaterThan(CHAPTERS.whole[0]);
  });
});

describe('the light', () => {
  const stops = lightStops(thread, FOCUS);
  const [first, second, third] = storyChecks(thread, FOCUS);

  it('only ever moves forward, and ends at the end of the thread', () => {
    const at = Array.from({ length: 101 }, (_, step) => lightAt(stops, step / 100));
    at.slice(1).forEach((value, index) => expect(value).toBeGreaterThanOrEqual(at[index]!));
    expect(lightAt(stops, 1)).toBe(thread.points.length - 1);
    expect(lightAt(stops, 5)).toBe(thread.points.length - 1);
    expect(lightAt([], 0.5)).toBe(0);
  });

  it('turns a check red only while its chapter tells of the problem', () => {
    expect(lightAt(stops, 0.17)).toBeLessThan(first.at);
    expect(lightAt(stops, 0.29)).toBeGreaterThan(first.at + 14);
    expect(lightAt(stops, 0.42)).toBeGreaterThan(second.at + 14);
    expect(lightAt(stops, 0.46)).toBeLessThan(third.at);
  });

  it('has turned all three green when the text says the check passed', () => {
    expect(lightAt(stops, 0.56)).toBeGreaterThan(third.at + 26);
  });

  it('refuses a step without three checks', () => {
    expect(() => storyChecks(thread, 0)).toThrow('three checks');
  });
});

describe('the words on the thread', () => {
  it('point at the curl they talk about', () => {
    const [first, second, third] = storyChecks(thread, FOCUS);
    const at = Object.fromEntries(storyTags(thread, FOCUS).map((tag) => [tag.name, tag.point]));
    expect(at).toMatchObject({
      check: first.at,
      problem: first.at,
      again: second.at,
      passed: third.at,
    });
    expect(at['write']).toBeLessThan(first.at);
    expect(at['fix']).toBeGreaterThan(first.at);
  });

  it('hold the other curls back only during the one step', () => {
    expect([hush(0), hush(0.4), hush(1)]).toEqual([0, 0.66, 0]);
  });
});
