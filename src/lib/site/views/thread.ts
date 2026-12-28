import { packSteps, type ThreadData, type ThreadStep } from '../../diagrams/thread.ts';
import type { TagName } from '../../diagrams/story-timing.ts';
import { buildRecordUrl } from '../../receipts/link.ts';
import { resultApproved } from '../../receipts/loop.ts';
import type { ShownNumber } from '../../receipts/proof.ts';
import type { TimelineStep } from '../../receipts/schema.ts';
import { THREAD_PARTS, THREAD_WORDS } from '../copy.ts';
import { fillStory, storyFacts, type HomeStory } from '../home-story.ts';
import { stepName, unitName } from '../names.ts';
import { shown } from '../shown.ts';
import type { SiteData } from '../types.ts';

/**
 * The thread's views (home loop story design): the steps it is drawn from,
 * the numbers beside it, and the story with the record's own counts in it.
 */

function partName(data: SiteData, step: TimelineStep): string {
  if (step.unit !== null) return unitName(step.unit, data.stepLines.units);
  return step.phase === 'ideation' || step.phase === 'inception'
    ? THREAD_PARTS.planning
    : THREAD_PARTS.release;
}

/** Every step with a loop and at least one check, in the order the steps ran. */
export function threadTimeline(data: SiteData): TimelineStep[] {
  return data.exported.timeline.filter(
    (step) =>
      data.index.loopByStep.has(step.stepKey) &&
      (data.index.lapsByStep.get(step.stepKey) ?? []).length > 0,
  );
}

export function threadSteps(data: SiteData): ThreadStep[] {
  return threadTimeline(data).map((step) => ({
    part: partName(data, step),
    name: stepName(step),
    approved: resultApproved(data.index.loopByStep.get(step.stepKey)?.approval ?? null),
    checks: [...(data.index.lapsByStep.get(step.stepKey) ?? [])]
      .sort((a, b) => a.lap - b.lap)
      .map((lap) => ({
        passed: lap.verdict === 'READY',
        findings: lap.findings,
        review: buildRecordUrl(data.commit, lap.reviewHref),
      })),
  }));
}

/** What the page hands to the script, as JSON in one attribute. */
export interface ThreadPayload {
  /** The start every review address shares; each one is stored without it. */
  base: string;
  steps: ThreadData;
  words: typeof THREAD_WORDS;
  /** Only with the scroll story: the step it follows and the words on the thread. */
  story?: { focus: number; tags: Record<TagName, string> };
}

function sharedStart(texts: readonly string[]): string {
  const [first = '', ...rest] = texts;
  let length = first.length;
  for (const text of rest) {
    while (!text.startsWith(first.slice(0, length))) length -= 1;
  }
  return first.slice(0, length);
}

export function threadPayload(
  steps: readonly ThreadStep[],
  story?: ThreadPayload['story'],
): ThreadPayload {
  const base = sharedStart(steps.flatMap((step) => step.checks.map((check) => check.review)));
  const short = steps.map((step) => ({
    ...step,
    checks: step.checks.map((check) => ({ ...check, review: check.review.slice(base.length) })),
  }));
  return {
    base,
    steps: packSteps(short),
    words: THREAD_WORDS,
    ...(story === undefined ? {} : { story }),
  };
}

export interface StoryView {
  focus: number;
  /** The story's lines with the record's counts in them. */
  lines: HomeStory;
  /** The three reviews the story follows. */
  reviews: string[];
  totals: { loops: ShownNumber; checks: ShownNumber; approvals: ShownNumber };
}

/** The story for `page`; undefined when a total has no record to link to. */
export function storyView(data: SiteData, story: HomeStory, page: string): StoryView | undefined {
  const facts = storyFacts(story, data.exported);
  const steps = threadTimeline(data);
  const focus = steps.findIndex((step) => step.stepKey === story.step);
  const loops = shown(page, { kind: 'loopTotals', name: 'loops' }, 'loops');
  const checks = shown(page, { kind: 'loopTotals', name: 'checks' }, 'checks');
  const approvals = shown(
    page,
    { kind: 'loopTotals', name: 'resultsApproved' },
    'results approved',
  );
  if (loops === undefined || checks === undefined || approvals === undefined) return undefined;
  const fill = <T extends { heading: string; text: string }>(chapter: T): T => ({
    ...chapter,
    heading: fillStory(chapter.heading, facts),
    text: fillStory(chapter.text, facts),
  });
  return {
    focus,
    lines: {
      ...story,
      write: fill(story.write),
      found: fill(story.found),
      again: fill(story.again),
      passed: fill(story.passed),
      onward: fill(story.onward),
    },
    reviews: threadSteps(data)[focus]?.checks.map((check) => check.review) ?? [],
    totals: { loops, checks, approvals },
  };
}
