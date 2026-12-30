import type { ShownNumber } from '../../receipts/proof.ts';
import type { Phase, TimelineStep } from '../../receipts/schema.ts';
import type { GroupMeasure } from '../../receipts/shown.ts';
import { displayAgentName, stepName, unitName } from '../names.ts';
import { shown } from '../shown.ts';
import { stepLineFor } from '../step-lines.ts';
import type {
  LoopLineView,
  SiteData,
  StepAgentView,
  TimelineGroup,
  TimelinePiece,
  TimelineStepView,
} from '../types.ts';
import { findingsId } from './findings.ts';
import { stepApproval, stepCount, stepRecordHref, RECORD_PAGE } from './loop.ts';

/**
 * The Work timeline (BR4.2, BR4.3, BR4.5): phases in the export's order,
 * Construction pieces in first-appearance order, and one view per step.
 */

const GROUP_COUNTS: readonly [GroupMeasure, string][] = [
  ['steps', 'steps'],
  ['decisions', 'decisions'],
  ['findings', 'findings'],
];

function present(numbers: (ShownNumber | undefined)[]): ShownNumber[] {
  return numbers.filter((number): number is ShownNumber => number !== undefined);
}

function groupCounts(page: string, phase: Phase, unit?: string): ShownNumber[] {
  return present(
    GROUP_COUNTS.map(([measure, label]) =>
      shown(
        page,
        unit === undefined
          ? { kind: 'group', phase, measure }
          : { kind: 'group', phase, unit, measure },
        label,
      ),
    ),
  );
}

export function phaseTitle(phase: string): string {
  return phase.charAt(0).toUpperCase() + phase.slice(1);
}

function loopLine(data: SiteData, step: TimelineStep, page: string): LoopLineView {
  const reviews = stepCount(page, step.stepKey, 'reviews', 'reviews');
  return {
    reviewed: (reviews?.value ?? 0) > 0,
    decisions: stepCount(page, step.stepKey, 'decisions', 'decisions'),
    reviews,
    findings: stepCount(page, step.stepKey, 'findings', 'findings'),
    settled: stepCount(page, step.stepKey, 'settled', 'settled'),
    approval: stepApproval(data, step),
  };
}

function stepAgents(data: SiteData, step: TimelineStep, page: string): StepAgentView[] {
  const seen = new Set<string>();
  const agents: StepAgentView[] = [];
  for (const run of data.index.agentsByStep.get(step.stepKey) ?? []) {
    const id = `${run.role}/${run.agent}`;
    if (seen.has(id)) {
      continue;
    }
    seen.add(id);
    const runs = shown(
      page,
      { kind: 'agent', role: run.role, agent: run.agent, stepKey: step.stepKey },
      'passes',
    );
    if (runs !== undefined) {
      agents.push({ role: run.role, name: displayAgentName(run.agent), runs });
    }
  }
  return agents;
}

/** One step: its name, its line or its counts, its loop line, agents and findings. */
export function timelineStepView(
  data: SiteData,
  step: TimelineStep,
  page: string = RECORD_PAGE,
): TimelineStepView {
  const line = stepLineFor(data.stepLines, step.stepKey);
  return {
    stepKey: step.stepKey,
    stepName: stepName(step),
    line,
    fallbackCounts:
      line === null
        ? present([
            stepCount(page, step.stepKey, 'decisions', 'decisions'),
            stepCount(page, step.stepKey, 'findings', 'findings'),
          ])
        : [],
    loop: loopLine(data, step, page),
    agents: stepAgents(data, step, page),
    findingsId:
      (data.index.findingsByStep.get(step.stepKey) ?? []).length > 0
        ? findingsId(step.stepKey)
        : null,
    recordHref: stepRecordHref(data, step),
  };
}

/** BR4.3: phases in export order (empty ones left out), with Construction pieces. */
export function timelineGroups(data: SiteData, page: string = RECORD_PAGE): TimelineGroup[] {
  const groups: TimelineGroup[] = [];
  for (const step of data.exported.timeline) {
    let group = groups.find((candidate) => candidate.phase === step.phase);
    if (group === undefined) {
      group = {
        phase: step.phase,
        title: phaseTitle(step.phase),
        counts: groupCounts(page, step.phase),
        steps: [],
        pieces: [],
      };
      groups.push(group);
    }
    const view = timelineStepView(data, step, page);
    if (step.unit === null) {
      group.steps.push(view);
      continue;
    }
    let piece: TimelinePiece | undefined = group.pieces.find(
      (candidate) => candidate.unit === step.unit,
    );
    if (piece === undefined) {
      piece = {
        unit: step.unit,
        title: unitName(step.unit, data.stepLines.units),
        counts: groupCounts(page, step.phase, step.unit),
        steps: [],
      };
      group.pieces.push(piece);
    }
    piece.steps.push(view);
  }
  return groups;
}
