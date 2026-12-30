import type { Guide } from '../../writing/types.ts';
import { stepName } from '../names.ts';
import { shown } from '../shown.ts';
import type { SiteData, WorkedStepView } from '../types.ts';
import { findingTotals } from './findings.ts';
import { loopRow, runningTotals, stepApproval, stepCount, stepRecordHref } from './loop.ts';

/**
 * The `#loop` guide's generated block (BR3.3): the worked step's name and
 * record link, its own counts, its approval, the outcome-note flag, the
 * honest-line count and the data for the chart slot. Returns null for a guide
 * with no worked step. The guide check (BR3.1) has already refused a worked
 * step that is missing or did not end at Oskari's approval, so a missing step
 * here is a programming error and throws.
 */
export function workedStepView(data: SiteData, guide: Guide, page: string): WorkedStepView | null {
  if (guide.workedStep === undefined) {
    return null;
  }
  const step = data.index.stepByKey.get(guide.workedStep);
  if (step === undefined) {
    throw new Error(
      `site: ${guide.file} names worked step ${guide.workedStep}, which is not in the export`,
    );
  }
  return {
    stepKey: step.stepKey,
    stepName: stepName(step),
    recordHref: stepRecordHref(data, step),
    counts: {
      decisions: stepCount(page, step.stepKey, 'decisions', 'decisions'),
      reviews: stepCount(page, step.stepKey, 'reviews', 'review passes'),
      findings: stepCount(page, step.stepKey, 'findings', 'findings'),
      settled: stepCount(page, step.stepKey, 'settled', 'settled'),
    },
    approval: stepApproval(data, step),
    showOutcomeNote: true,
    honestCount: shown(page, { kind: 'loopExits', exit: 'no-gate' }, 'steps'),
    row: loopRow(data, step, page),
    running: runningTotals(data, page),
    totals: findingTotals(page),
  };
}
