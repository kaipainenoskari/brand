import type {
  Approval,
  FixSource,
  LapCause,
  LoopExit,
  LoopLap,
  LoopTotals,
  RecordEvent,
  StepLoop,
  Verdict,
} from './schema.ts';

/**
 * The loop functions (R-30a, R-31a to R-31c, R-32a's selection, R-37a;
 * NFR design contract 3). Every function here is pure and total: it never
 * throws, and a null time never lets it claim a cause or an approval.
 */

/** What the loop functions need to know about a timeline step. */
export interface LoopStepRef {
  stepKey: string;
  stage: string;
  unit: string | null;
  done: boolean;
  waiting: boolean;
  reopened: boolean;
}

/** What the loop functions need to know about a lap. */
export interface LapRef {
  lap: number;
  verdict: Verdict;
  at: string | null;
}

/** The audit facts of one step, gathered by `stepEventFacts`. */
export interface StepEventFacts {
  /** Times of Oskari's change requests for the step (`gate-rejected`, `plan-changes`). */
  changeRequests: string[];
  /** Times of the backward jumps that reopened the step (R-31a). */
  reopenJumps: string[];
  /** Every Oskari approval for the step, at any time (R-31b). */
  approvals: Approval[];
}

/** The links an approval points at (R-31b). */
export interface ApprovalHrefs {
  /** The state file, for gate and checkpoint approvals. */
  stateHref: string;
  /** The step's questions file, for a plan approval; the state file when there is none. */
  questionsHref: string | null;
}

/** A candidate diary fix line: its time and where it is, never its text. */
export interface FixLineCandidate {
  at: string;
  href: string;
}

function time(value: string): number {
  return Date.parse(value);
}

/**
 * Gathers a step's change requests and Oskari approvals from the events
 * (R-26a, R-31b). `reopenJumps` comes from the timeline, which knows the
 * step order.
 */
export function stepEventFacts(
  step: Pick<LoopStepRef, 'stage' | 'unit'>,
  events: readonly RecordEvent[],
  reopenJumps: readonly string[],
  hrefs: ApprovalHrefs,
): StepEventFacts {
  const changeRequests: string[] = [];
  const approvals: Approval[] = [];
  const isCodeStep = step.stage === 'code-generation';
  for (const event of events) {
    switch (event.type) {
      case 'gate-rejected':
        // A gate rejection carries no Unit: it never matches a Construction step (R-26a).
        if (step.unit === null && event.stage === step.stage) {
          changeRequests.push(event.at);
        }
        break;
      case 'plan-changes':
        if (step.unit !== null && isCodeStep && event.unit === step.unit) {
          changeRequests.push(event.at);
        }
        break;
      case 'gate-approved':
        if (!event.byOskari || !event.stages.includes(step.stage)) {
          break;
        }
        if (event.unit === null && step.unit === null) {
          approvals.push({ kind: 'gate', at: event.at, href: hrefs.stateHref });
        } else if (event.unit !== null && event.unit === step.unit) {
          approvals.push({ kind: 'checkpoint', at: event.at, href: hrefs.stateHref });
        }
        break;
      case 'plan-approved':
        if (event.byOskari && step.unit !== null && isCodeStep && event.unit === step.unit) {
          approvals.push({
            kind: 'plan',
            at: event.at,
            href: hrefs.questionsHref ?? hrefs.stateHref,
          });
        }
        break;
      default:
        break;
    }
  }
  return { changeRequests, reopenJumps: [...reopenJumps], approvals };
}

function lastReopen(facts: StepEventFacts): number | null {
  const times = facts.reopenJumps.map(time).filter((value) => !Number.isNaN(value));
  return times.length === 0 ? null : Math.max(...times);
}

/**
 * R-31b: Oskari's latest approval for the step that is later than the last
 * jump reopening it, or null. It is computed whatever the exit is.
 */
export function stepApproval(facts: StepEventFacts): Approval | null {
  const reopened = lastReopen(facts);
  let latest: Approval | null = null;
  for (const approval of facts.approvals) {
    const at = time(approval.at);
    if (Number.isNaN(at) || (reopened !== null && at <= reopened)) {
      continue;
    }
    if (latest === null || at >= time(latest.at)) {
      latest = approval;
    }
  }
  return latest;
}

/**
 * R-30a: why lap n was run. Oskari's change request between the two laps
 * comes first, then a fix after a failed lap, then a reopening jump, else
 * `reworked`. With a null time on either lap, only `fix` or `reworked`.
 */
export function lapCause(prev: LapRef | null, lap: LapRef, facts: StepEventFacts): LapCause {
  if (prev === null) {
    return 'first';
  }
  const failed = prev.verdict === 'NOT-READY';
  if (prev.at === null || lap.at === null) {
    return failed ? 'fix' : 'reworked';
  }
  const from = time(prev.at);
  const to = time(lap.at);
  const between = (value: string): boolean => {
    const at = time(value);
    return at > from && at < to;
  };
  if (facts.changeRequests.some(between)) {
    return 'oskari-changes';
  }
  if (failed) {
    return 'fix';
  }
  if (facts.reopenJumps.some(between)) {
    return 'revisited';
  }
  return 'reworked';
}

/**
 * R-31c: how the step's ring ends, the first that holds: waiting, the last
 * lap failed, approved, reopened, else no-gate.
 */
export function loopExit(
  step: Pick<LoopStepRef, 'waiting' | 'reopened'>,
  laps: readonly Pick<LapRef, 'verdict'>[],
  approval: Approval | null,
): LoopExit {
  if (step.waiting) {
    return 'waiting';
  }
  if (laps.at(-1)?.verdict === 'NOT-READY') {
    return 'not-checked-again';
  }
  if (approval !== null) {
    return 'approved';
  }
  if (step.reopened) {
    return 'reopened';
  }
  return 'no-gate';
}

/**
 * R-32a's selection: the matching diary line with the earliest time at or
 * after the lap's time. With a null lap time no line is taken.
 */
export function selectFixLine<T extends FixLineCandidate>(
  candidates: readonly T[],
  lapAt: string | null,
): T | null {
  if (lapAt === null) {
    return null;
  }
  const from = time(lapAt);
  let best: T | null = null;
  for (const candidate of candidates) {
    const at = time(candidate.at);
    if (Number.isNaN(at) || at < from) {
      continue;
    }
    if (best === null || at < time(best.at)) {
      best = candidate;
    }
  }
  return best;
}

/**
 * R-32 with R-32a: a failed lap's fix is the step's next review file, else
 * its diary fix line, else not recorded (null). A passed lap has none.
 */
export function fixSource(
  lap: Pick<LapRef, 'verdict'>,
  nextReviewHref: string | null,
  diaryFix: Pick<FixLineCandidate, 'href'> | null,
): FixSource | null {
  if (lap.verdict !== 'NOT-READY') {
    return null;
  }
  if (nextReviewHref !== null) {
    return { kind: 'review', href: nextReviewHref };
  }
  if (diaryFix !== null) {
    return { kind: 'diary', href: diaryFix.href };
  }
  return null;
}

/** True for Oskari's approval of a finished result; approving a plan comes before the result exists. */
export function resultApproved(approval: StepLoop['approval']): boolean {
  return approval !== null && approval.kind !== 'plan';
}

/**
 * The six numbers under the loop graph (R-37, R-37a). `fixedCheckedAgain` and
 * `fixedNotCheckedAgain` count the findings of failed laps, not the laps.
 */
export function loopTotals(
  loops: readonly Pick<StepLoop, 'approval'>[],
  laps: readonly Pick<LoopLap, 'stepKey' | 'lap' | 'verdict' | 'findings' | 'fixSource'>[],
): LoopTotals {
  let checksFailed = 0;
  let fixedCheckedAgain = 0;
  let fixedNotCheckedAgain = 0;
  for (const lap of laps) {
    if (lap.verdict !== 'NOT-READY') {
      continue;
    }
    checksFailed += 1;
    const checkedAgain = laps.some((other) => other.stepKey === lap.stepKey && other.lap > lap.lap);
    if (checkedAgain) {
      fixedCheckedAgain += lap.findings;
    } else if (lap.fixSource?.kind === 'diary') {
      fixedNotCheckedAgain += lap.findings;
    }
  }
  return {
    loops: loops.length,
    checks: laps.length,
    checksFailed,
    fixedCheckedAgain,
    fixedNotCheckedAgain,
    approvedByOskari: loops.filter((loop) => loop.approval !== null).length,
    resultsApproved: loops.filter(({ approval }) => resultApproved(approval)).length,
  };
}
