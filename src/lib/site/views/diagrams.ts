import type {
  AgentGraphModel,
  ChartModel,
  ChartSeries,
  GraphNode,
  PhaseBand,
} from '../../diagrams/types.ts';
import { buildRecordUrl } from '../../receipts/link.ts';
import type { ShownNumber } from '../../receipts/proof.ts';
import type { LoopLap, ReceiptsExport, Verdict } from '../../receipts/schema.ts';
import {
  CHART_MARKER_LABEL,
  LOOP_NUMBER_LABELS,
  MOVED_ON,
  NOT_CHECKED_AGAIN,
  NOT_PASSED_LAST,
  REOPENED_LINE,
  WAITING,
} from '../copy.ts';
import { displayAgentName, stepName } from '../names.ts';
import { shown } from '../shown.ts';
import type { AgentsView, RunningTotalRow, SiteData } from '../types.ts';
import { approvalView, lastFixRecorded } from './loop.ts';
import { partName, threadTimeline } from './thread.ts';

/**
 * The diagram views (u6 frontend-components "Diagram view functions";
 * BR1.1, BR1.2, BR1.6, BR3.1 to BR3.5, NFR8.9, NFR13.6, NFR13.7; review
 * fixes R-01 and R-06). The only U6 code that reads U5's site data. Every
 * number they return is a ShownNumber from `shown()`, asked once per page;
 * an unresolved one is left out and recorded as unresolved by `shown()`.
 */

export interface LapView {
  lap: number;
  lapRef: string;
  findings: ShownNumber | undefined;
  reviewer: string;
  verdict: Verdict;
  reviewHref: string;
  /** The fix's link; `not-recorded` for a NOT-READY lap with no later lap and no fix source; null on READY. */
  fix: { href: string } | 'not-recorded' | null;
}

export interface DecisionView {
  text: string;
  href?: string;
}

export interface RingView {
  index: number;
  stepKey: string;
  /** The part of the build the step belongs to; many parts have a step of the same name. */
  part: string;
  /** The full step name, never cut. */
  stepName: string;
  laps: LapView[];
  passes: ShownNumber | undefined;
  decision: DecisionView;
}

export interface LoopNumberView {
  name: keyof typeof LOOP_NUMBER_LABELS;
  number: ShownNumber;
}

export interface LoopsView {
  rings: RingView[];
  /** The six numbers of BR3.1, minus any that did not resolve. */
  numbers: LoopNumberView[];
}

function fixOf(lap: LoopLap, next: LoopLap | undefined, commit: string): LapView['fix'] {
  if (lap.verdict === 'READY') return null;
  if (lap.fixSource !== null) return { href: buildRecordUrl(commit, lap.fixSource.href) };
  if (next !== undefined) return { href: buildRecordUrl(commit, next.reviewHref) };
  return 'not-recorded';
}

function decisionOf(data: SiteData, stepKey: string): DecisionView {
  const step = data.index.stepByKey.get(stepKey);
  const loop = data.index.loopByStep.get(stepKey);
  const approval =
    step === undefined
      ? undefined
      : approvalView(step, loop, data.commit, lastFixRecorded(data, stepKey));
  const linked = approval?.kind === 'approved' ? { href: approval.href } : {};
  switch (loop?.exit) {
    case 'approved':
      return approval === undefined ? { text: MOVED_ON } : { text: approval.text, ...linked };
    case 'reopened':
      return { text: REOPENED_LINE, ...linked };
    case 'waiting':
      return { text: WAITING };
    case 'not-checked-again':
      return {
        text:
          approval?.text ?? (lastFixRecorded(data, stepKey) ? NOT_CHECKED_AGAIN : NOT_PASSED_LAST),
        ...linked,
      };
    default:
      return { text: MOVED_ON };
  }
}

function sixNumbers(data: SiteData, page: string): LoopNumberView[] {
  const totals: (keyof typeof LOOP_NUMBER_LABELS & keyof ReceiptsExport['loopTotals'])[] = [
    'loops',
    'checks',
    'checksFailed',
    'fixedCheckedAgain',
  ];
  if (data.exported.loopTotals.fixedNotCheckedAgain > 0) totals.push('fixedNotCheckedAgain');
  const numbers: LoopNumberView[] = [];
  for (const name of totals) {
    const number = shown(page, { kind: 'loopTotals', name }, LOOP_NUMBER_LABELS[name]);
    if (number !== undefined) numbers.push({ name, number });
  }
  const approved = shown(
    page,
    { kind: 'loopTotals', name: 'resultsApproved' },
    LOOP_NUMBER_LABELS.approved,
  );
  if (approved !== undefined) numbers.push({ name: 'approved', number: approved });
  return numbers;
}

/** Every loop with its checks for `page`, or undefined when the record has no loop with a lap. */
export function loopsView(data: SiteData, page: string): LoopsView | undefined {
  const steps = threadTimeline(data);
  if (steps.length === 0) return undefined;
  const rings: RingView[] = steps.map((step, index) => {
    const laps = [...(data.index.lapsByStep.get(step.stepKey) ?? [])].sort((a, b) => a.lap - b.lap);
    return {
      index,
      stepKey: step.stepKey,
      part: partName(data, step),
      stepName: stepName(step),
      laps: laps.map((lap, at): LapView => ({
        lap: lap.lap,
        lapRef: lap.lapRef,
        findings: shown(page, { kind: 'lap', lapRef: lap.lapRef }, 'findings'),
        reviewer: displayAgentName(lap.reviewer),
        verdict: lap.verdict,
        reviewHref: buildRecordUrl(data.commit, lap.reviewHref),
        fix: fixOf(lap, laps[at + 1], data.commit),
      })),
      passes: shown(page, { kind: 'loopLaps', stepKey: step.stepKey }, 'passes'),
      decision: decisionOf(data, step.stepKey),
    };
  });
  return { rings, numbers: sixNumbers(data, page) };
}

/** Every number the loops section draws: the totals, each lap's findings and each loop's passes. */
export function loopsNumbers(view: LoopsView): ShownNumber[] {
  return [
    ...view.numbers.map((item) => item.number),
    ...view.rings.flatMap((ring) => [
      ...ring.laps.flatMap((lap) => (lap.findings === undefined ? [] : [lap.findings])),
      ...(ring.passes === undefined ? [] : [ring.passes]),
    ]),
  ];
}

function phaseName(phase: string): string {
  return phase.charAt(0).toUpperCase() + phase.slice(1);
}

/**
 * The phase bands over `stepKeys` (default: every timeline step), in order:
 * each run of steps in one phase is one band, by index into `stepKeys`.
 */
export function phaseBands(
  data: Pick<SiteData, 'exported' | 'index'>,
  stepKeys: readonly string[] = data.exported.timeline.map((step) => step.stepKey),
): PhaseBand[] {
  const bands: PhaseBand[] = [];
  stepKeys.forEach((key, index) => {
    const phase = data.index.stepByKey.get(key)?.phase ?? '';
    const name = phaseName(phase);
    const last = bands.at(-1);
    if (last !== undefined && last.name === name) {
      last.last = index;
    } else {
      bands.push({ name, first: index, last: index });
    }
  });
  return bands;
}

/** The agent graph's model from U5's view; counts are the view's ShownNumbers themselves. */
export function agentGraphModel(view: AgentsView): AgentGraphModel {
  const seen = new Set<string>();
  const node = (id: string, kind: GraphNode['kind'], num: ShownNumber): GraphNode[] => {
    if (seen.has(id)) return [];
    seen.add(id);
    return [{ id, label: id, kind, num }];
  };
  const leads = view.agents
    .filter((agent) => agent.role === 'lead')
    .flatMap((agent) => node(agent.name, 'lead', agent.runs));
  const agents = view.agents
    .filter((agent) => agent.role !== 'lead')
    .flatMap((agent) => node(agent.name, 'agent', agent.runs));
  const context = view.context.flatMap((entry) => node(entry.label, 'context', entry.files));
  return {
    leads,
    agents,
    context,
    lines: view.lines.map((line) => ({ from: line.from, verb: line.verb, to: line.to })),
  };
}

const SERIES: { name: ChartSeries['name']; field: 'decisions' | 'findings' | 'settled' }[] = [
  { name: 'decisions', field: 'decisions' },
  { name: 'raised', field: 'findings' },
  { name: 'settled', field: 'settled' },
];

/** The loop chart's model: the three running series, the bands and the worked step. */
export function loopChartModel(
  running: readonly RunningTotalRow[],
  bands: readonly PhaseBand[],
  row?: { stepKey: string },
): ChartModel {
  const series = SERIES.map(({ name, field }): ChartSeries => {
    let previous = 0;
    const values = running.map((point) => {
      previous = point[field]?.value ?? previous;
      return previous;
    });
    const end = running.at(-1)?.[field];
    return end === undefined ? { name, values } : { name, values, end };
  });
  const index =
    row === undefined ? -1 : running.findIndex((point) => point.stepKey === row.stepKey);
  return {
    steps: running.length,
    series,
    bands: [...bands],
    ...(index < 0 ? {} : { marker: { index, label: CHART_MARKER_LABEL } }),
  };
}
