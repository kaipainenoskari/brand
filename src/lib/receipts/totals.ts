import type { TotalsPoint } from './schema.ts';

/** One step's own counts, after the same-ID merge (R-08). */
export type StepCounts = TotalsPoint;

/**
 * R-36: one point per timeline step, cumulative over decisions, findings
 * raised, findings settled and reviews, in timeline order. A step with no
 * review still has its point. The last point equals the receipt counts.
 * Pure and total.
 */
export function totals(steps: readonly StepCounts[]): TotalsPoint[] {
  const running = { decisions: 0, findingsRaised: 0, findingsSettled: 0, reviews: 0 };
  return steps.map((step) => {
    running.decisions += step.decisions;
    running.findingsRaised += step.findingsRaised;
    running.findingsSettled += step.findingsSettled;
    running.reviews += step.reviews;
    return { stepKey: step.stepKey, ...running };
  });
}
