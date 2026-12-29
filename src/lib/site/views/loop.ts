import { buildRecordTreeUrl, buildRecordUrl } from '../../receipts/link.ts';
import { resultApproved } from '../../receipts/loop.ts';
import type { ShownNumber } from '../../receipts/proof.ts';
import type { StepLoop, TimelineStep } from '../../receipts/schema.ts';
import { recordFolder, type RunningMeasure, type StepMeasure } from '../../receipts/shown.ts';
import type { WorkAnchor } from '../../writing/schema.ts';
import {
  APPROVALS_LINE,
  approvedBy,
  guideBackLink as guideBackLinkText,
  NOT_CHECKED_AGAIN,
  NOT_IN_RECORD,
  NOT_PASSED_LAST,
  WAITING,
} from '../copy.ts';
import { stepName } from '../names.ts';
import { shown } from '../shown.ts';
import type { ApprovalView, LoopRow, RunningTotalRow, SiteData, TextLink } from '../types.ts';
import { pieceHref } from './home.ts';

/**
 * The loop views (W2 Work `#loop`; BR3.4, BR4.5): one row per step, the
 * running totals, the approvals line and the back link to the `#loop` guide.
 */

export const RECORD_PAGE = '/record';

/**
 * True when the record holds a fix for the step's last check. Only then may a
 * page say that its problems were fixed.
 */
export function lastFixRecorded(data: SiteData, stepKey: string): boolean {
  const laps = data.index.lapsByStep.get(stepKey) ?? [];
  const last = Math.max(...laps.map((lap) => lap.lap));
  return laps.some((lap) => lap.lap === last && lap.fixSource !== null);
}

/**
 * BR4.5 approval wording. A loop that ended `not-checked-again` says so, and
 * names Oskari's approval only when it was of that result, not of the plan;
 * otherwise the record's approval, linked to its file; else waiting; else
 * "approval not in record".
 */
export function approvalView(
  step: Pick<TimelineStep, 'waiting'>,
  loop: StepLoop | undefined,
  commit: string,
  fixRecorded: boolean,
): ApprovalView {
  const ending = fixRecorded ? NOT_CHECKED_AGAIN : NOT_PASSED_LAST;
  const unchecked = loop?.exit === 'not-checked-again';
  if (unchecked && !resultApproved(loop.approval)) {
    return { kind: 'not-checked-again', text: ending };
  }
  if (loop?.approval != null) {
    return {
      kind: 'approved',
      approvalKind: loop.approval.kind,
      text: `${unchecked ? `${ending} · ` : ''}${approvedBy(loop.approval.kind)}`,
      href: buildRecordUrl(commit, loop.approval.href),
    };
  }
  if (step.waiting) {
    return { kind: 'waiting', text: WAITING };
  }
  return { kind: 'not-in-record', text: NOT_IN_RECORD };
}

/**
 * A step's approval on a page. A step that was never reviewed has no loop, so
 * its approval comes from the recorded gate; a stage that ran more than once
 * is left as "not in record", because the event names no attempt.
 */
export function stepApproval(data: SiteData, step: TimelineStep): ApprovalView {
  const loop = data.index.loopByStep.get(step.stepKey);
  const view = approvalView(step, loop, data.commit, lastFixRecorded(data, step.stepKey));
  if (loop !== undefined || view.kind !== 'not-in-record' || step.unit !== null) return view;
  const runs = data.exported.timeline.filter((other) => other.stage === step.stage);
  const approved = data.exported.events.some(
    (event) =>
      event.type === 'gate-approved' &&
      event.byOskari &&
      event.unit === null &&
      event.stage === step.stage,
  );
  if (!approved || runs.length > 1 || !step.done) return view;
  return {
    kind: 'approved',
    approvalKind: 'gate',
    text: approvedBy('gate'),
    href: buildRecordUrl(data.commit, `${recordFolder(data.exported)}/aidlc-state.md`),
  };
}

/** A step's own count of one measure, recorded on `page`. */
export function stepCount(
  page: string,
  stepKey: string,
  measure: StepMeasure,
  label: string,
): ShownNumber | undefined {
  return shown(page, { kind: 'step', stepKey, measure }, label);
}

/** The step's record folder at the build commit. */
export function stepRecordHref(data: SiteData, step: TimelineStep): string {
  return buildRecordTreeUrl(data.commit, step.recordPath);
}

export function loopRow(data: SiteData, step: TimelineStep, page: string): LoopRow {
  return {
    stepKey: step.stepKey,
    stepName: stepName(step),
    decisions: stepCount(page, step.stepKey, 'decisions', 'decisions'),
    reviews: stepCount(page, step.stepKey, 'reviews', 'reviews'),
    findings: stepCount(page, step.stepKey, 'findings', 'findings'),
    settled: stepCount(page, step.stepKey, 'settled', 'settled'),
    approval: stepApproval(data, step),
  };
}

/** One row per step, in timeline order. */
export function loopRows(data: SiteData, page: string = RECORD_PAGE): LoopRow[] {
  return data.exported.timeline.map((step) => loopRow(data, step, page));
}

function running(page: string, stepKey: string, measure: RunningMeasure, label: string) {
  return shown(page, { kind: 'running', stepKey, measure }, label);
}

/** The running totals after each step, from the export's `totals` points. */
export function runningTotals(data: SiteData, page: string = RECORD_PAGE): RunningTotalRow[] {
  const rows: RunningTotalRow[] = [];
  for (const point of data.exported.totals) {
    const step = data.index.stepByKey.get(point.stepKey);
    if (step === undefined) {
      continue;
    }
    rows.push({
      stepKey: point.stepKey,
      stepName: stepName(step),
      decisions: running(page, point.stepKey, 'decisions', 'decisions'),
      findings: running(page, point.stepKey, 'findings', 'findings'),
      settled: running(page, point.stepKey, 'settled', 'settled'),
      reviews: running(page, point.stepKey, 'reviews', 'reviews'),
    });
  }
  return rows;
}

export interface ApprovalsView {
  line: string;
  /** The steps that moved on with no gate (`loopExits.no-gate`). */
  honestCount: ShownNumber | undefined;
}

export function approvalsView(page: string = RECORD_PAGE): ApprovalsView {
  return {
    line: APPROVALS_LINE,
    honestCount: shown(page, { kind: 'loopExits', exit: 'no-gate' }, 'steps'),
  };
}

/**
 * BR3.4: "How this works in general: <title> guide" for the guide with this
 * anchor, or null when none has it (the site data warns once).
 */
export function guideBackLink(data: SiteData, anchor: WorkAnchor): TextLink | null {
  const guide = data.writing.guides.find((candidate) => candidate.workAnchor === anchor);
  return guide === undefined
    ? null
    : { label: guideBackLinkText(guide.title), href: pieceHref(guide.slug) };
}
