import { beforeEach, describe, expect, it } from 'vitest';
import { unpackSteps } from '../../../src/lib/diagrams/thread.ts';
import { loadHomeStory, type HomeStory } from '../../../src/lib/site/home-story.ts';
import { collected } from '../../../src/lib/site/shown.ts';
import type { SiteData } from '../../../src/lib/site/types.ts';
import { storyView, threadPayload, threadSteps } from '../../../src/lib/site/views/thread.ts';
import { fixtureSite, FIXTURE_COMMIT } from '../fixture.ts';

const STEP = 'construction/u1-demo/functional-design#1';
let data: SiteData;
let story: HomeStory;

/** The fixture with a third check on one step, so the story has something to follow. */
beforeEach(async () => {
  data = await fixtureSite((input) => {
    const exported = structuredClone(input.exported);
    const last = exported.laps.find((lap) => lap.stepKey === STEP && lap.lap === 2)!;
    exported.laps.push({ ...last, lap: 3, lapRef: `${STEP}/lap-3` });
    last.verdict = 'NOT-READY';
    return { ...input, exported };
  });
  const words = await loadHomeStory();
  story = { ...words, step: STEP, found: { ...words.found, quote: 'Fixed thing!' } };
});

describe('threadSteps', () => {
  it('gives each looped step its part, name, approval and checks, in order', () => {
    const steps = threadSteps(data);
    expect(steps.map((step) => [step.part, step.name, step.approved, step.checks.length])).toEqual([
      ['Planning', 'Intent Capture', true, 1],
      ['Planning', 'Rough Mockups', false, 1],
      ['Planning', 'Requirements Analysis', false, 1],
      ['Demo piece', 'Functional Design', false, 3],
      ['Demo piece', 'Code Generation', false, 1],
    ]);
    expect(steps[3]?.checks.map((check) => check.passed)).toEqual([false, false, true]);
    expect(steps[0]?.checks[0]?.review).toContain(`/blob/${FIXTURE_COMMIT}/`);
  });
});

describe('threadPayload', () => {
  it('stores each review address once, short, and gives it back whole', () => {
    const steps = threadSteps(data);
    const payload = threadPayload(steps);
    const back = unpackSteps(payload.steps).flatMap((step) =>
      step.checks.map((check) => payload.base + check.review),
    );
    expect(back).toEqual(steps.flatMap((step) => step.checks.map((check) => check.review)));
    expect(payload.base.length).toBeGreaterThan(20);
    expect(payload).not.toHaveProperty('story');
  });

  it('carries the story only when there is one, and survives having no steps', () => {
    const extra = { focus: 3, tags: story.tags };
    expect(threadPayload(threadSteps(data), extra).story).toEqual(extra);
    expect(threadPayload([])).toMatchObject({ base: '', steps: [] });
  });
});

describe('storyView', () => {
  it('follows the right step, with its reviews and the record’s counts in the words', () => {
    const view = storyView(data, story, '/');
    expect(view?.focus).toBe(3);
    expect(view?.reviews).toEqual(threadSteps(data)[3]?.checks.map((check) => check.review));
    expect(view?.lines.found.heading).toBe('The check found one problems.');
    expect(JSON.stringify(view?.lines)).not.toMatch(/\{(first|second)\}/);
    expect(view?.totals.loops.value).toBe(5);
    expect(view?.totals.approvals.key).toBe('loopTotals.resultsApproved');
  });

  it('is left out when a total has no record behind it', () => {
    const context = collected().context!;
    context.exported = { ...context.exported, loopExits: undefined } as never;
    context.exported.loopTotals = undefined as never;
    let view: unknown;
    try {
      view = storyView(data, story, '/');
    } catch {
      view = undefined;
    }
    expect(view).toBeUndefined();
  });
});
