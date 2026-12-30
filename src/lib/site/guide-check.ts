import type { ReceiptsExport } from '../receipts/schema.ts';
import type { Guide, Note } from '../writing/types.ts';
import type { SiteProblem } from './types.ts';

/**
 * The guide build check (functional-spec W3; BR3.1, BR3.2) and the slug check
 * (BR1.3). Every problem from every guide is collected; nothing here throws.
 * Draft guides are checked the same way, because a draft still builds and its
 * numbers must still trace.
 */

/** The slug U5 refuses: `/guides/index` would shadow the Guides page. */
export const REFUSED_SLUG = 'index';

/** True when the export names an agent run other than the orchestrator's lead runs (BR3.2, BR4.7). */
export function hasAgentData(exported: Pick<ReceiptsExport, 'agents'>): boolean {
  return exported.agents.some((run) => run.role !== 'lead');
}

/**
 * BR3.1, as changed on 2026-12-29: what is wrong with a guide's worked step, or undefined
 * when its last check passed. An exit of `no-gate` is a passed check that moved on without
 * Oskari; the page then says so instead of showing an approval.
 */
export function workedStepProblem(
  stepKey: string,
  exported: Pick<ReceiptsExport, 'timeline' | 'loops'>,
): string | undefined {
  if (!exported.timeline.some((step) => step.stepKey === stepKey)) {
    return 'not in the export';
  }
  const loop = exported.loops.find((entry) => entry.stepKey === stepKey);
  if (loop === undefined) {
    return 'not reviewed';
  }
  if (loop.exit !== 'approved' && loop.exit !== 'no-gate') {
    const approval = loop.approval === null ? 'no approval' : `approval ${loop.approval.kind}`;
    return `the record shows exit ${loop.exit}, ${approval}`;
  }
  return undefined;
}

export function guideProblems(
  guides: readonly Guide[],
  notes: readonly Note[],
  exported: Pick<ReceiptsExport, 'timeline' | 'loops' | 'agents'>,
): SiteProblem[] {
  const problems: SiteProblem[] = [];

  for (const piece of [...guides, ...notes]) {
    if (piece.slug === REFUSED_SLUG) {
      problems.push({
        file: piece.file,
        message: `the slug '${REFUSED_SLUG}' is refused: /guides/${REFUSED_SLUG} would shadow the Guides page`,
      });
    }
  }

  for (const guide of guides) {
    if (guide.workedStep !== undefined) {
      const problem = workedStepProblem(guide.workedStep, exported);
      if (problem !== undefined) {
        problems.push({
          file: guide.file,
          field: 'workedStep',
          stepKey: guide.workedStep,
          message: `the worked step must end on a check that passed: ${problem}`,
        });
      }
    }
    if (guide.workAnchor === '#agent-graph' && !hasAgentData(exported)) {
      problems.push({ file: guide.file, message: `no agent data in the export for ${guide.file}` });
    }
  }

  return problems;
}
