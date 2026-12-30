import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadReceiptsExport } from '../../src/lib/receipts/load.ts';
import type { ReceiptsExport } from '../../src/lib/receipts/schema.ts';
import {
  countWord,
  fillStory,
  HOME_STORY_PATH,
  loadHomeStory,
  parseHomeStory,
  storyFacts,
  type HomeStory,
} from '../../src/lib/site/home-story.ts';

const text = readFileSync(HOME_STORY_PATH, 'utf8');
let story: HomeStory;
let exported: ReceiptsExport;

beforeAll(async () => {
  [story, exported] = await Promise.all([loadHomeStory(), loadReceiptsExport()]);
});

describe('the story file', () => {
  it('tells what the record says today', () => {
    const facts = storyFacts(story, exported);
    const laps = exported.laps.filter((lap) => lap.stepKey === story.step);
    expect([facts.first, facts.second]).toEqual([laps[0]?.findings, laps[1]?.findings]);
  });

  it.each([
    ['a typed count', 'heading: The third check passed.', 'heading: Check 3 passed.', 'no digit'],
    [
      'an empty line',
      'text: Scroll to follow one piece of work through its checks.',
      "text: ''",
      'opening.text',
    ],
    ['an unknown field', 'tags:\n', 'extra: x\ntags:\n', 'extra'],
    ['broken YAML', 'tags:\n', 'tags: [\n', 'not valid YAML'],
  ])('refuses %s, naming the place', (_name, from, to, message) => {
    expect(text).toContain(from);
    expect(() => parseHomeStory(text.replace(from, to))).toThrow(message);
  });

  it('says which file cannot be read', async () => {
    await expect(loadHomeStory('nowhere.yaml')).rejects.toThrow('nowhere.yaml');
  });
});

describe('the record behind the story', () => {
  it('stops the build when a check of the step changes', () => {
    const changed = structuredClone(exported);
    const lap = changed.laps.find((one) => one.stepKey === story.step && one.lap === 3);
    lap!.verdict = 'NOT-READY';
    expect(() => storyFacts(story, changed)).toThrow('three checks');
  });

  it('stops the build when the step is gone or has another check', () => {
    expect(() => storyFacts({ ...story, step: 'nope#1' }, exported)).toThrow('three checks');
    const more = structuredClone(exported);
    more.laps.push({ ...more.laps.find((one) => one.stepKey === story.step)!, lap: 4 });
    expect(() => storyFacts(story, more)).toThrow('three checks');
  });

  it('stops the build when the retold finding is not in the first check', () => {
    const found = { ...story.found, proof: 'Nobody wrote this.' };
    expect(() => storyFacts({ ...story, found }, exported)).toThrow('first check');
  });
});

describe('the counts in the text', () => {
  it('reads as a word below ten and as digits from ten', () => {
    expect([0, 1, 9, 10, 12].map(countWord)).toEqual(['no', 'one', 'nine', '10', '12']);
  });

  it('gets a capital only where it starts a sentence', () => {
    const facts = { first: 3, second: 9 };
    expect(fillStory('{first} of them. {second} more, or {second}.', facts)).toBe(
      'Three of them. Nine more, or nine.',
    );
    expect(fillStory('No number.', facts)).toBe('No number.');
  });
});
