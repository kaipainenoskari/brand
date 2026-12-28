import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  readLaps,
  readReviewer,
  readVerdict,
  reviewNumber,
  type ReviewFile,
} from '../../src/lib/receipts/facts/laps.ts';
import type { RecordEvent } from '../../src/lib/receipts/schema.ts';

const R = 'tests/fixtures/record';

function review(relative: string): ReviewFile {
  const path = `${R}/${relative}`;
  const name = relative.split('/').at(-1) ?? '';
  return { path, number: reviewNumber(name) ?? 0, text: readFileSync(path, 'utf8') };
}

function completed(at: string, stage: string, unit: string | null = null): RecordEvent {
  return { type: 'review-completed', at, stage, unit, stages: [stage], byOskari: false };
}

const roughStep = {
  stepKey: 'ideation/rough-mockups#1',
  stage: 'rough-mockups',
  unit: null,
  recordPath: `${R}/ideation/rough-mockups`,
};

describe('reviewNumber', () => {
  it('reads the number with parseInt and refuses other names', () => {
    expect(reviewNumber('review-01.md')).toBe(1);
    expect(reviewNumber('review-10.md')).toBe(10);
    expect(reviewNumber('notes.md')).toBeUndefined();
    expect(reviewNumber('review-1.txt')).toBeUndefined();
  });
});

describe('readLaps (R-27 to R-29)', () => {
  it('gives one lap per review file with verdict, reviewer and the matching event time', () => {
    const reviews = [
      review('ideation/rough-mockups/reviews/review-02.md'),
      review('ideation/rough-mockups/reviews/review-01.md'),
    ];
    const events = [
      completed('2026-12-14T09:20:00Z', 'rough-mockups'),
      completed('2026-12-14T09:22:00Z', 'intent-capture'),
      completed('2026-12-14T09:30:00Z', 'rough-mockups'),
    ];
    const { result, notices } = readLaps(reviews, events, roughStep);
    expect(notices).toEqual([]);
    expect(result).toEqual([
      {
        lapRef: 'ideation/rough-mockups#1/lap-1',
        stepKey: 'ideation/rough-mockups#1',
        lap: 1,
        verdict: 'READY',
        reviewer: 'aidlc-product-lead-agent',
        at: '2026-12-14T09:20:00Z',
        reviewHref: `${R}/ideation/rough-mockups/reviews/review-01.md`,
      },
      {
        lapRef: 'ideation/rough-mockups#1/lap-2',
        stepKey: 'ideation/rough-mockups#1',
        lap: 2,
        verdict: 'READY',
        reviewer: 'aidlc-product-lead-agent',
        at: '2026-12-14T09:30:00Z',
        reviewHref: `${R}/ideation/rough-mockups/reviews/review-02.md`,
      },
    ]);
  });

  it('orders review-10 after review-9', () => {
    const base = `${R}/construction/u1-demo/nfr-requirements/reviews`;
    const reviews = [
      review(`${base.slice(R.length + 1)}/review-10.md`),
      review(`${base.slice(R.length + 1)}/review-9.md`),
    ];
    const step = {
      stepKey: 'construction/u1-demo/nfr-requirements#1',
      stage: 'nfr-requirements',
      unit: 'u1-demo',
      recordPath: `${R}/construction/u1-demo/nfr-requirements`,
    };
    const { result } = readLaps(reviews, [], step);
    expect(result.map((lap) => [lap.lap, lap.verdict])).toEqual([
      [1, 'NOT-READY'],
      [2, 'READY'],
    ]);
  });

  it('gives every lap a null time and one notice when the event count differs', () => {
    const reviews = [
      review('ideation/rough-mockups/reviews/review-01.md'),
      review('ideation/rough-mockups/reviews/review-02.md'),
    ];
    const { result, notices } = readLaps(
      reviews,
      [completed('2026-12-14T09:20:00Z', 'rough-mockups')],
      roughStep,
    );
    expect(result.map((lap) => lap.at)).toEqual([null, null]);
    expect(notices).toEqual([
      {
        path: `${R}/ideation/rough-mockups`,
        reason:
          'review times do not match review files for ideation/rough-mockups#1 (1 events, 2 files)',
      },
    ]);
  });

  it('matches events by Unit as well as stage', () => {
    const step = { ...roughStep, stage: 'functional-design', unit: 'u1-demo' };
    const reviews = [review('ideation/rough-mockups/reviews/review-01.md')];
    const events = [
      completed('2026-12-14T10:00:00Z', 'functional-design', 'u2-demo'),
      completed('2026-12-14T10:05:00Z', 'functional-design', 'u1-demo'),
    ];
    expect(readLaps(reviews, events, step).result[0]?.at).toBe('2026-12-14T10:05:00Z');
  });

  it('gives no laps and no notice for no review files', () => {
    expect(readLaps([], [completed('2026-12-14T10:00:00Z', 'rough-mockups')], roughStep)).toEqual({
      result: [],
      notices: [],
    });
  });
});

describe('verdict and reviewer lines are required', () => {
  it('reads the plain and the bold verdict line', () => {
    expect(readVerdict('Verdict: READY\n', 'x.md')).toBe('READY');
    expect(readVerdict('**Verdict:** NOT-READY (2 Major)\n', 'x.md')).toBe('NOT-READY');
  });

  it('stops on a review file with no verdict, naming it', () => {
    expect(() => readVerdict('**Reviewer:** a\n', 'r/reviews/review-01.md')).toThrow(
      'r/reviews/review-01.md:1: review file has no **Verdict:** READY or NOT-READY line',
    );
  });

  it('stops on a review file with no reviewer, naming it', () => {
    expect(() => readReviewer('**Verdict:** READY\n', 'r/reviews/review-02.md')).toThrow(
      'r/reviews/review-02.md:1: review file has no **Reviewer:** line',
    );
  });

  it('stops on a reviewer that is not a slug, with its line (NFR8.4)', () => {
    expect(() => readReviewer('x\n**Reviewer:** Product<script>\n', 'r/review-03.md')).toThrow(
      'r/review-03.md:2: reviewer "Product<script>" is not a lower-case slug',
    );
  });
});
