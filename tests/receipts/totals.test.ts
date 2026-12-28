import { describe, expect, it } from 'vitest';
import { totals } from '../../src/lib/receipts/totals.ts';

// A written fixture: four steps, the third with no review at all.
const steps = [
  { stepKey: 'ideation/a#1', decisions: 3, findingsRaised: 4, findingsSettled: 1, reviews: 2 },
  { stepKey: 'ideation/b#1', decisions: 0, findingsRaised: 1, findingsSettled: 0, reviews: 1 },
  { stepKey: 'inception/c#1', decisions: 2, findingsRaised: 0, findingsSettled: 0, reviews: 0 },
  {
    stepKey: 'construction/u1/d#1',
    decisions: 1,
    findingsRaised: 2,
    findingsSettled: 2,
    reviews: 2,
  },
];

describe('totals (R-36)', () => {
  it('gives one cumulative point per step, equal to the values written here', () => {
    expect(totals(steps)).toEqual([
      { stepKey: 'ideation/a#1', decisions: 3, findingsRaised: 4, findingsSettled: 1, reviews: 2 },
      { stepKey: 'ideation/b#1', decisions: 3, findingsRaised: 5, findingsSettled: 1, reviews: 3 },
      { stepKey: 'inception/c#1', decisions: 5, findingsRaised: 5, findingsSettled: 1, reviews: 3 },
      {
        stepKey: 'construction/u1/d#1',
        decisions: 6,
        findingsRaised: 7,
        findingsSettled: 3,
        reviews: 5,
      },
    ]);
  });

  it('ends on the counts: the last point equals the sums', () => {
    const last = totals(steps).at(-1);
    const sum = (field: 'decisions' | 'findingsRaised' | 'findingsSettled' | 'reviews') =>
      steps.reduce((total, step) => total + step[field], 0);
    expect(last).toMatchObject({
      decisions: sum('decisions'),
      findingsRaised: sum('findingsRaised'),
      findingsSettled: sum('findingsSettled'),
      reviews: sum('reviews'),
    });
  });

  it('keeps a step with no review in the series', () => {
    expect(totals(steps).map((point) => point.stepKey)).toContain('inception/c#1');
  });

  it('is empty for an empty timeline', () => {
    expect(totals([])).toEqual([]);
  });
});
