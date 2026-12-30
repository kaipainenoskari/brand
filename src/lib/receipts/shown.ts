import { buildRecordTreeUrl, buildRecordUrl } from './link.ts';
import type {
  AgentRun,
  ContextLabel,
  LoopExit,
  LoopTotals,
  Phase,
  ReceiptKey,
  ReceiptsExport,
  TimelineStep,
  TotalsPoint,
} from './schema.ts';

/**
 * Where a shown number comes from (u5 functional-spec W4 "Shown-number
 * sources"). Every source is a field or a fixed count over the export, never
 * a typed number. `running` and the optional `stepKey` on `agent` are the two
 * additive kinds of the U5 code-generation plan (Step 8). `lap` and
 * `loopLaps` are the two additive kinds of BR3.5 (u6 code-generation plan
 * Step 3): a lap's findings and a loop's lap count, for the diagrams.
 */
export type StepMeasure = 'decisions' | 'reviews' | 'findings' | 'settled' | 'unsettled';
export type GroupMeasure = 'steps' | 'decisions' | 'findings' | 'settled' | 'reviews';
/** `sentBack` and `notes` split the unsettled ones by whether their check failed or passed. */
export type FindingsMeasure = 'total' | 'settled' | 'unsettled' | 'sentBack' | 'notes';
export type RunningMeasure = 'decisions' | 'findings' | 'settled' | 'reviews';

export type ShownSource =
  | { kind: 'receipt'; key: ReceiptKey }
  | { kind: 'loopTotals'; name: keyof LoopTotals }
  | { kind: 'step'; stepKey: string; measure: StepMeasure }
  | { kind: 'group'; phase: Phase; unit?: string; measure: GroupMeasure }
  | { kind: 'findings'; measure: FindingsMeasure }
  | { kind: 'loopExits'; exit: LoopExit }
  | { kind: 'agent'; role: AgentRun['role']; agent: string; stepKey?: string }
  | { kind: 'context'; label: ContextLabel }
  | { kind: 'running'; stepKey: string; measure: RunningMeasure }
  | { kind: 'lap'; lapRef: string }
  | { kind: 'loopLaps'; stepKey: string };

/** A resolved source: its value and the repo path its link points at. */
export interface ResolvedSource {
  value: number;
  path: string;
  /** True for a folder (`/tree/` link), false for a file (`/blob/` link). */
  folder: boolean;
}

/** The canonical text of a source, used as the shown number's `key`. */
export function sourceKey(source: ShownSource): string {
  switch (source.kind) {
    case 'receipt':
      return source.key;
    case 'loopTotals':
      return `loopTotals.${source.name}`;
    case 'step':
      return `step:${source.stepKey}.${source.measure}`;
    case 'group':
      return `group:${source.phase}${source.unit === undefined ? '' : `/${source.unit}`}.${source.measure}`;
    case 'findings':
      return `findings.${source.measure}`;
    case 'loopExits':
      return `loopExits.${source.exit}`;
    case 'agent':
      return `agent:${source.role}/${source.agent}${source.stepKey === undefined ? '' : `@${source.stepKey}`}.runs`;
    case 'context':
      return `context:${source.label}.files`;
    case 'running':
      return `running:${source.stepKey}.${source.measure}`;
    case 'lap':
      return `lap:${source.lapRef}.findings`;
    case 'loopLaps':
      return `loop:${source.stepKey}.laps`;
  }
}

/** The longest folder every path sits in (segment-wise), or undefined when they share none. */
export function longestCommonFolder(paths: readonly string[]): string | undefined {
  const [first, ...rest] = paths.map((path) => path.split('/'));
  if (first === undefined) {
    return undefined;
  }
  let length = first.length;
  for (const segments of rest) {
    let index = 0;
    while (index < length && index < segments.length && segments[index] === first[index]) {
      index += 1;
    }
    length = index;
  }
  return length === 0 ? undefined : first.slice(0, length).join('/');
}

function dirname(path: string): string | undefined {
  const cut = path.lastIndexOf('/');
  return cut <= 0 ? undefined : path.slice(0, cut);
}

/**
 * The record folder (W4): the folder of the state file the `stages-done`
 * receipt names; without that receipt, the longest common folder of every
 * step's `recordPath`.
 */
export function recordFolder(
  exported: Pick<ReceiptsExport, 'receipts' | 'timeline'>,
): string | undefined {
  const stages = exported.receipts.find((receipt) => receipt.key === 'stages-done');
  if (stages !== undefined) {
    return dirname(stages.sourcePath);
  }
  return longestCommonFolder(exported.timeline.map((step) => step.recordPath));
}

/** The state file the `stages-done` receipt names, if any. */
function stateFile(exported: Pick<ReceiptsExport, 'receipts'>): string | undefined {
  return exported.receipts.find((receipt) => receipt.key === 'stages-done')?.sourcePath;
}

interface StepCounts {
  decisions: number;
  reviews: number;
  findings: number;
  settled: number;
}

/** One step's own counts: its totals point minus the previous point. */
function stepCounts(totals: readonly TotalsPoint[], stepKey: string): StepCounts | undefined {
  const index = totals.findIndex((point) => point.stepKey === stepKey);
  const point = totals[index];
  if (point === undefined) {
    return undefined;
  }
  const previous = totals[index - 1];
  return {
    decisions: point.decisions - (previous?.decisions ?? 0),
    reviews: point.reviews - (previous?.reviews ?? 0),
    findings: point.findingsRaised - (previous?.findingsRaised ?? 0),
    settled: point.findingsSettled - (previous?.findingsSettled ?? 0),
  };
}

function inFolder(path: string | undefined, value: number): ResolvedSource | undefined {
  return path === undefined ? undefined : { value, path, folder: true };
}

function resolveGroup(
  exported: ReceiptsExport,
  source: Extract<ShownSource, { kind: 'group' }>,
): ResolvedSource | undefined {
  const steps = exported.timeline.filter(
    (step: TimelineStep) =>
      step.phase === source.phase && (source.unit === undefined || step.unit === source.unit),
  );
  if (steps.length === 0) {
    return undefined;
  }
  const folder = longestCommonFolder(steps.map((step) => step.recordPath));
  if (source.measure === 'steps') {
    return inFolder(folder, steps.length);
  }
  let sum = 0;
  for (const step of steps) {
    const counts = stepCounts(exported.totals, step.stepKey);
    if (counts === undefined) {
      return undefined;
    }
    sum += counts[source.measure];
  }
  return inFolder(folder, sum);
}

function resolveAgent(
  exported: ReceiptsExport,
  source: Extract<ShownSource, { kind: 'agent' }>,
): ResolvedSource | undefined {
  const order = new Map(exported.timeline.map((step) => [step.stepKey, step.order]));
  const runs = exported.agents
    .filter(
      (run) =>
        run.role === source.role &&
        run.agent === source.agent &&
        (source.stepKey === undefined || run.stepKey === source.stepKey),
    )
    .map((run, index) => ({ run, index }))
    .sort(
      (a, b) =>
        (order.get(a.run.stepKey) ?? Number.MAX_SAFE_INTEGER) -
          (order.get(b.run.stepKey) ?? Number.MAX_SAFE_INTEGER) || a.index - b.index,
    );
  const first = runs[0];
  return first === undefined
    ? undefined
    : { value: runs.length, path: first.run.recordHref, folder: false };
}

function resolveContext(exported: ReceiptsExport, label: ContextLabel): ResolvedSource | undefined {
  const hrefs = [
    ...new Set(exported.context.filter((entry) => entry.label === label).map((e) => e.recordHref)),
  ];
  const [only] = hrefs;
  if (only === undefined) {
    return undefined;
  }
  if (hrefs.length === 1) {
    // "step outputs" entries are step folders (R-34); the others are files.
    return { value: 1, path: only, folder: label === 'step outputs' };
  }
  return inFolder(recordFolder(exported), hrefs.length);
}

const RUNNING_FIELD = {
  decisions: 'decisions',
  findings: 'findingsRaised',
  settled: 'findingsSettled',
  reviews: 'reviews',
} as const satisfies Record<RunningMeasure, keyof TotalsPoint>;

/** BR3.5: a loop's lap count, linked to its step folder; undefined without the step or its loop. */
function resolveLoopLaps(exported: ReceiptsExport, stepKey: string): ResolvedSource | undefined {
  const step = exported.timeline.find((candidate) => candidate.stepKey === stepKey);
  const loop = exported.loops.find((candidate) => candidate.stepKey === stepKey);
  if (step === undefined || loop === undefined) {
    return undefined;
  }
  const value = exported.laps.filter((lap) => lap.stepKey === stepKey).length;
  return { value, path: step.recordPath, folder: true };
}

function resolve(exported: ReceiptsExport, source: ShownSource): ResolvedSource | undefined {
  switch (source.kind) {
    case 'receipt': {
      const receipt = exported.receipts.find((candidate) => candidate.key === source.key);
      return receipt === undefined
        ? undefined
        : { value: receipt.count, path: receipt.sourcePath, folder: receipt.key !== 'stages-done' };
    }
    case 'loopTotals': {
      const value = exported.loopTotals[source.name];
      return typeof value === 'number' ? inFolder(recordFolder(exported), value) : undefined;
    }
    case 'step': {
      const step = exported.timeline.find((candidate) => candidate.stepKey === source.stepKey);
      const counts = stepCounts(exported.totals, source.stepKey);
      if (step === undefined || counts === undefined) {
        return undefined;
      }
      const value =
        source.measure === 'unsettled' ? counts.findings - counts.settled : counts[source.measure];
      return { value, path: step.recordPath, folder: true };
    }
    case 'group':
      return resolveGroup(exported, source);
    case 'findings': {
      const failed = new Set(
        exported.laps.filter((lap) => lap.verdict !== 'READY').map((lap) => lap.reviewHref),
      );
      const open = exported.findings.filter((finding) => finding.outcome !== 'settled');
      const sentBack = open.filter((finding) => failed.has(finding.reviewPath)).length;
      const values: Record<FindingsMeasure, number> = {
        total: exported.findings.length,
        settled: exported.findings.length - open.length,
        unsettled: open.length,
        sentBack,
        notes: open.length - sentBack,
      };
      return inFolder(recordFolder(exported), values[source.measure]);
    }
    case 'loopExits': {
      const value = exported.loops.filter((loop) => loop.exit === source.exit).length;
      const file = stateFile(exported);
      return file === undefined
        ? inFolder(recordFolder(exported), value)
        : { value, path: file, folder: false };
    }
    case 'agent':
      return resolveAgent(exported, source);
    case 'context':
      return resolveContext(exported, source.label);
    case 'running': {
      const point = exported.totals.find((candidate) => candidate.stepKey === source.stepKey);
      return point === undefined
        ? undefined
        : inFolder(recordFolder(exported), point[RUNNING_FIELD[source.measure]]);
    }
    case 'lap': {
      const lap = exported.laps.find((candidate) => candidate.lapRef === source.lapRef);
      return lap === undefined
        ? undefined
        : { value: lap.findings, path: lap.reviewHref, folder: false };
    }
    case 'loopLaps':
      return resolveLoopLaps(exported, source.stepKey);
  }
}

/**
 * Resolves a source in the export (W4). Returns undefined when the source
 * names something the export does not have. Pure; it never throws.
 */
export function resolveShownSource(
  exported: ReceiptsExport,
  source: ShownSource,
): ResolvedSource | undefined {
  try {
    return resolve(exported, source);
  } catch {
    return undefined;
  }
}

/** A resolved source's record link at the build commit: `/tree/` for a folder, `/blob/` for a file. Throws on a bad commit or path. */
export function resolvedHref(commit: string, resolved: ResolvedSource): string {
  return resolved.folder
    ? buildRecordTreeUrl(commit, resolved.path)
    : buildRecordUrl(commit, resolved.path);
}
