import { PHASES, type Phase, type RecordEvent } from './schema.ts';

/**
 * The timeline (R-12 to R-16, R-31a; NFR design review fix 1): the ordered
 * steps of the record, with `done`, `waiting` and `reopened`. Pure; it never
 * reads a file and never throws.
 */

/** One line of `## Stage Progress`. */
export interface StageLine {
  phase: Phase;
  stage: string;
  box: string;
}

/** What the timeline needs from the state file. */
export interface StateInfo {
  stages: StageLine[];
  currentStage: string | null;
}

/** A step folder found in the record (the caller applies R-12 and R-13's file tests). */
export interface StepFolder {
  phase: Phase;
  stage: string;
  unit: string | null;
  /** Repo-relative folder path. */
  path: string;
}

export interface StepInfo {
  stepKey: string;
  phase: Phase;
  stage: string;
  stageName: string;
  unit: string | null;
  attempt: number;
  order: number;
  done: boolean;
  waiting: boolean;
  reopened: boolean;
  recordPath: string;
}

const STAGE_LINE = /^- \[([ x\-?RS])\] ([a-z0-9][a-z0-9-]*) — (?:EXECUTE|SKIP)$/;
const PHASE_HEADING = /^### ([A-Z]+) PHASE\s*$/;
const CURRENT_STAGE = /^- \*\*Current Stage\*\*:\s*(\S*)\s*$/;
/** Boxes that make a stage outside Construction a step (R-12). */
const STEP_BOXES = new Set(['x', '-', '?', 'R']);

const KNOWN_WORDS: Record<string, string> = {
  nfr: 'NFR',
  ci: 'CI',
  ai: 'AI',
  and: 'and',
  ux: 'UX',
};

/** The stage name from its slug, title-cased with known words kept ("NFR Requirements"). */
export function stageName(stage: string): string {
  return stage
    .split('-')
    .map((word) => KNOWN_WORDS[word] ?? `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
    .join(' ');
}

function isPhase(value: string): value is Phase {
  return (PHASES as readonly string[]).includes(value);
}

/** Reads `## Stage Progress` (with its phase headings) and the `Current Stage` line. */
export function parseState(text: string): StateInfo {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const stages: StageLine[] = [];
  let currentStage: string | null = null;
  let inProgress = false;
  let phase: Phase | undefined;
  for (const line of lines) {
    const current = CURRENT_STAGE.exec(line);
    if (current !== null) {
      currentStage = current[1] === '' || current[1] === undefined ? null : current[1];
    }
    if (line.startsWith('## ')) {
      inProgress = line.trim() === '## Stage Progress';
      continue;
    }
    if (!inProgress) {
      continue;
    }
    const heading = PHASE_HEADING.exec(line);
    if (heading !== null) {
      const name = (heading[1] ?? '').toLowerCase();
      phase = isPhase(name) ? name : undefined;
      continue;
    }
    const match = STAGE_LINE.exec(line);
    if (match !== null && phase !== undefined) {
      stages.push({ phase, stage: match[2] ?? '', box: match[1] ?? ' ' });
    }
  }
  return { stages, currentStage };
}

function unitNumber(unit: string): number {
  const match = /\d+/.exec(unit);
  return match === null ? Number.POSITIVE_INFINITY : Number.parseInt(match[0], 10);
}

function time(value: string): number {
  return Date.parse(value);
}

function stepKeyOf(phase: Phase, stage: string, unit: string | null): string {
  return unit === null ? `${phase}/${stage}#1` : `construction/${unit}/${stage}#1`;
}

/** The ordered steps without their progress flags (R-12 to R-15). */
function orderedSteps(
  state: StateInfo,
  folders: readonly StepFolder[],
): Omit<StepInfo, 'done' | 'waiting' | 'reopened'>[] {
  const stageIndex = new Map(state.stages.map((line, index) => [line.stage, index]));
  const phaseOrder: Phase[] = [];
  for (const line of state.stages) {
    if (!phaseOrder.includes(line.phase)) {
      phaseOrder.push(line.phase);
    }
  }
  if (!phaseOrder.includes('construction')) {
    phaseOrder.push('construction');
  }

  const result: Omit<StepInfo, 'done' | 'waiting' | 'reopened'>[] = [];
  const add = (folder: StepFolder): void => {
    result.push({
      stepKey: stepKeyOf(folder.phase, folder.stage, folder.unit),
      phase: folder.phase,
      stage: folder.stage,
      stageName: stageName(folder.stage),
      unit: folder.unit,
      attempt: 1,
      order: result.length,
      recordPath: folder.path,
    });
  };

  for (const phase of phaseOrder) {
    if (phase === 'initialization') {
      continue;
    }
    if (phase === 'construction') {
      const construction = folders
        .filter((folder) => folder.phase === 'construction' && folder.unit !== null)
        .sort((a, b) => {
          const unitA = a.unit ?? '';
          const unitB = b.unit ?? '';
          const byNumber = unitNumber(unitA) - unitNumber(unitB);
          if (byNumber !== 0 && !Number.isNaN(byNumber)) return byNumber;
          if (unitA !== unitB) return unitA < unitB ? -1 : 1;
          const indexA = stageIndex.get(a.stage) ?? Number.POSITIVE_INFINITY;
          const indexB = stageIndex.get(b.stage) ?? Number.POSITIVE_INFINITY;
          if (indexA !== indexB) return indexA < indexB ? -1 : 1;
          return a.stage < b.stage ? -1 : a.stage > b.stage ? 1 : 0;
        });
      construction.forEach(add);
      continue;
    }
    for (const line of state.stages) {
      if (line.phase !== phase || !STEP_BOXES.has(line.box)) {
        continue;
      }
      const folder = folders.find(
        (candidate) =>
          candidate.phase === phase && candidate.stage === line.stage && candidate.unit === null,
      );
      if (folder !== undefined) {
        add(folder);
      }
    }
  }
  return result;
}

/**
 * The position in the timeline a backward jump to `target` reopens from: the
 * first step of that stage, else the first step at or after it in Stage
 * Progress order. Undefined when the target is unknown, so it reopens nothing.
 */
function jumpPosition(
  target: string,
  steps: readonly Pick<StepInfo, 'stage' | 'order'>[],
  stageIndex: ReadonlyMap<string, number>,
): number | undefined {
  const exact = steps.find((step) => step.stage === target);
  if (exact !== undefined) {
    return exact.order;
  }
  const targetIndex = stageIndex.get(target);
  if (targetIndex === undefined) {
    return undefined;
  }
  return steps.find((step) => (stageIndex.get(step.stage) ?? -1) >= targetIndex)?.order;
}

/**
 * The times of the backward jumps that reopened a step (R-31): a jump to
 * stage T reopens every step at or after T in timeline order.
 */
export function reopeningJumps(
  step: Pick<StepInfo, 'order'>,
  steps: readonly Pick<StepInfo, 'stage' | 'order'>[],
  state: StateInfo,
  events: readonly RecordEvent[],
): string[] {
  const stageIndex = new Map(state.stages.map((line, index) => [line.stage, index]));
  return events
    .filter((event) => event.type === 'stage-jumped')
    .filter((event) => {
      const position = jumpPosition(event.stage, steps, stageIndex);
      return position !== undefined && step.order >= position;
    })
    .map((event) => event.at);
}

function latest(times: readonly string[]): number | null {
  const values = times.map(time).filter((value) => !Number.isNaN(value));
  return values.length === 0 ? null : Math.max(...values);
}

/**
 * `steps(state, folders, events)`: the ordered timeline steps (R-12 to R-15)
 * with their progress (R-31a).
 * - Outside Construction a step is done when its box is `x`, and waiting when
 *   it is the current stage and not done.
 * - In Construction a step is done when its latest `unit-completed` is at or
 *   after its latest `unit-started` and later than the last jump reopening
 *   it. It is waiting when its latest `unit-started` has no `unit-completed`
 *   at or after it, or when it is the first Construction step not done and
 *   the current stage is its stage.
 * - A step that a jump reopened, that had begun before that jump, and that
 *   is neither done nor waiting since, is reopened.
 */
export function steps(
  state: StateInfo,
  folders: readonly StepFolder[],
  events: readonly RecordEvent[],
): StepInfo[] {
  const ordered = orderedSteps(state, folders);
  const boxes = new Map(state.stages.map((line) => [line.stage, line.box]));

  const result: StepInfo[] = ordered.map((step) => {
    const jumps = reopeningJumps(step, ordered, state, events);
    const lastJump = latest(jumps);
    if (step.unit === null) {
      const done = boxes.get(step.stage) === 'x';
      const waiting = !done && state.currentStage === step.stage;
      return { ...step, done, waiting, reopened: !done && !waiting && lastJump !== null };
    }
    const own = events.filter((event) => event.unit === step.unit && event.stage === step.stage);
    const lastStart = latest(
      own.filter((event) => event.type === 'unit-started').map((event) => event.at),
    );
    const lastComplete = latest(
      own.filter((event) => event.type === 'unit-completed').map((event) => event.at),
    );
    const done =
      lastComplete !== null &&
      (lastStart === null || lastComplete >= lastStart) &&
      (lastJump === null || lastComplete > lastJump);
    const openStart = lastStart !== null && (lastComplete === null || lastComplete < lastStart);
    const begunBeforeJump =
      lastJump !== null &&
      own.some(
        (event) =>
          (event.type === 'unit-started' || event.type === 'unit-completed') &&
          time(event.at) <= lastJump,
      );
    return { ...step, done, waiting: openStart, reopened: !done && !openStart && begunBeforeJump };
  });

  // The first Construction step not done waits when the current stage is its stage (R-31a).
  const firstOpen = result.find((step) => step.unit !== null && !step.done);
  if (firstOpen !== undefined && !firstOpen.waiting && state.currentStage === firstOpen.stage) {
    firstOpen.waiting = true;
    firstOpen.reopened = false;
  }
  return result;
}
