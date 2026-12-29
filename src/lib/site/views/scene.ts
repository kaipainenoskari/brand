import type { KnotId, SceneCheck, SceneStep } from '../../diagrams/scene.ts';
import type { LoopLap, TimelineStep } from '../../receipts/schema.ts';
import { OUTCOMES, SCENE_WORDS } from '../copy.ts';
import { firstSentence } from '../first-sentence.ts';
import type { HomeStory } from '../home-story.ts';
import { displayAgentName } from '../names.ts';
import { stepLineFor } from '../step-lines.ts';
import type { SiteData } from '../types.ts';
import { lastFixRecorded } from './loop.ts';
import { sharedStart, threadSteps, threadTimeline } from './thread.ts';

/**
 * The Work page's scene as data (work scene design, "Honesty rules"): every
 * agent, verdict, quote and approval comes from the record, and what the
 * record does not say is left out.
 */

export const WORK_PAGE = '/work';

/** The most severe first; a severity that is not here comes last. */
const SEVERITIES = ['Critical', 'High', 'Major', 'Medium', 'Minor', 'Low'];
/** A quote shorter than this says nothing, and a longer one does not fit whole. */
const QUOTE_LENGTH = [30, 190] as const;

const reviewerKnot = (name: string): KnotId | null =>
  name === 'product-lead' || name === 'architecture-reviewer' ? name : null;

function quoteOf(data: SiteData, lap: LoopLap): string {
  if (lap.verdict === 'READY') return '';
  const rank = (severity: string) => {
    const at = SEVERITIES.indexOf(severity);
    return at < 0 ? SEVERITIES.length : at;
  };
  const [worst] = data.exported.findings
    .filter((finding) => finding.reviewPath === lap.reviewHref)
    .sort((a, b) => rank(a.severity) - rank(b.severity));
  const sentence = firstSentence(worst?.text ?? '');
  const whole = /[.!?]$/.test(sentence);
  return whole && sentence.length >= QUOTE_LENGTH[0] && sentence.length <= QUOTE_LENGTH[1]
    ? sentence
    : '';
}

function writerOf(data: SiteData, step: TimelineStep): KnotId | null {
  const runs = data.exported.agents.filter((agent) => agent.stepKey === step.stepKey);
  if (runs.some((run) => run.kind === 'code-build')) return 'developer';
  return runs.some((run) => run.agent === 'orchestrator') ? 'orchestrator' : null;
}

/** How the step ended, only as far as the record tells it. */
export function outcomeOf(data: SiteData, step: TimelineStep): string {
  const loop = data.index.loopByStep.get(step.stepKey);
  const lines: string[] = [];
  if (loop?.exit === 'not-checked-again') {
    const fixed = lastFixRecorded(data, step.stepKey);
    lines.push(fixed ? OUTCOMES.notCheckedAgain : OUTCOMES.noFixRecorded);
  }
  if (loop?.exit === 'reopened') lines.push(OUTCOMES.reopened);
  else if (loop?.exit === 'waiting') lines.push(OUTCOMES.waiting);
  else if (loop?.approval?.kind === 'plan') lines.push(OUTCOMES.planOnly);
  else if (loop?.approval != null) lines.push(OUTCOMES.approved);
  else if (loop?.exit === 'no-gate') {
    lines.push(step.phase === 'construction' ? OUTCOMES.movedOnAsSet : OUTCOMES.movedOn);
  }
  return lines.join(' ');
}

export function sceneSteps(data: SiteData): SceneStep[] {
  const drawn = threadSteps(data);
  return threadTimeline(data).flatMap((step, index): SceneStep[] => {
    const base = drawn[index];
    if (base === undefined) return [];
    const laps = [...(data.index.lapsByStep.get(step.stepKey) ?? [])].sort((a, b) => a.lap - b.lap);
    return [
      {
        ...base,
        line: stepLineFor(data.stepLines, step.stepKey) ?? '',
        writer: writerOf(data, step),
        outcome: outcomeOf(data, step),
        checks: laps.flatMap((lap, at): SceneCheck[] => {
          const check = base.checks[at];
          const name = displayAgentName(lap.reviewer);
          const by = reviewerKnot(name);
          const who = by === null ? name : SCENE_WORDS.knots[by];
          return check === undefined ? [] : [{ ...check, by, who, quote: quoteOf(data, lap) }];
        }),
      },
    ];
  });
}

/** What the page hands to the script, as JSON in one attribute. */
export interface ScenePayload {
  /** The start every review address shares; each one is stored without it. */
  base: string;
  /** The step the opening button shows. */
  start: number;
  steps: SceneStep[];
  words: typeof SCENE_WORDS;
}

/** The scene's data; its button opens the loop that Home tells. */
export function scenePayload(data: SiteData, story: Pick<HomeStory, 'step'>): ScenePayload {
  const steps = sceneSteps(data);
  const base = sharedStart(steps.flatMap((step) => step.checks.map((check) => check.review)));
  const start = threadTimeline(data).findIndex((step) => step.stepKey === story.step);
  return {
    base,
    start: Math.max(0, start),
    steps: steps.map((step) => ({
      ...step,
      checks: step.checks.map((check) => ({ ...check, review: check.review.slice(base.length) })),
    })),
    words: SCENE_WORDS,
  };
}
