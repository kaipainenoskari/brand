import { buildRecordUrl } from '../../receipts/link.ts';
import type { ReviewFinding } from '../../receipts/schema.ts';
import { FINDINGS_ACCOUNT } from '../copy.ts';
import { firstSentence } from '../first-sentence.ts';
import { stepName, unitName } from '../names.ts';
import { shown } from '../shown.ts';
import type { FindingGroupView, FindingRowView, FindingTotalsView, SiteData } from '../types.ts';
import { RECORD_PAGE } from './loop.ts';

/**
 * The review findings views (W2 Work `#findings`; BR4.4): one row per
 * finding, in timeline order and then the export's finding order, and the
 * totals.
 */

export function findingRow(data: SiteData, finding: ReviewFinding): FindingRowView {
  const step = data.index.stepByKey.get(finding.stepKey);
  const severity = finding.severity.trim();
  return {
    findingRef: finding.findingRef,
    findingId: finding.findingId,
    stepName: step === undefined ? finding.stepKey : stepName(step),
    outcome: finding.outcome,
    severity: severity === '' ? null : severity,
    sentence: firstSentence(finding.text),
    href: buildRecordUrl(data.commit, finding.reviewPath),
  };
}

/** The rows of one step, in export order. */
export function stepFindingRows(data: SiteData, stepKey: string): FindingRowView[] {
  return (data.index.findingsByStep.get(stepKey) ?? []).map((finding) => findingRow(data, finding));
}

/** The page anchor of one step's findings. */
export function findingsId(stepKey: string): string {
  return `findings-${stepKey.replace(/[^a-z0-9]+/gi, '-')}`;
}

/** Every finding once, step by step in timeline order; steps without findings are left out. */
export function findingGroups(data: SiteData): FindingGroupView[] {
  return data.exported.timeline.flatMap((step) => {
    const rows = stepFindingRows(data, step.stepKey);
    if (rows.length === 0) return [];
    const piece = step.unit === null ? '' : `${unitName(step.unit, data.stepLines.units)}: `;
    return [{ id: findingsId(step.stepKey), title: `${piece}${stepName(step)}`, rows }];
  });
}

export function findingTotals(page: string = RECORD_PAGE): FindingTotalsView {
  return {
    total: shown(page, { kind: 'findings', measure: 'total' }, 'findings'),
    settled: shown(page, { kind: 'findings', measure: 'settled' }, FINDINGS_ACCOUNT.settled),
    sentBack: shown(page, { kind: 'findings', measure: 'sentBack' }, FINDINGS_ACCOUNT.sentBack),
    notes: shown(page, { kind: 'findings', measure: 'notes' }, FINDINGS_ACCOUNT.notes),
  };
}
