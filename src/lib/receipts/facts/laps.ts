import { RecordFormatError, type Notice, type Parsed } from '../errors.ts';
import { isSlug, type RecordEvent, type Verdict } from '../schema.ts';

/**
 * The lap reader (R-27 to R-29; NFR design contract 2): a step's laps are its
 * review files in number order, each with its verdict, its reviewer and the
 * time of the matching `review-completed` event. Pure.
 */

export interface ReviewFile {
  /** Repo-relative path of `reviews/review-N.md`. */
  path: string;
  /** N, read with parseInt, so review-10 comes after review-9. */
  number: number;
  text: string;
}

export interface LapFact {
  lapRef: string;
  stepKey: string;
  lap: number;
  verdict: Verdict;
  reviewer: string;
  at: string | null;
  reviewHref: string;
}

export interface LapStep {
  stepKey: string;
  stage: string;
  unit: string | null;
  /** The step folder, named by the time-mismatch notice. */
  recordPath: string;
}

const REVIEW_NAME = /^review-(\d+)\.md$/;
const VERDICT_LINE = /^(?:\*\*Verdict:\*\*|Verdict:)\s*(NOT-READY|READY)\b/;
const REVIEWER_LINE = /^\*\*Reviewer:\*\*\s*(\S+)/;

/** The number of a review file name (`review-07.md` gives 7), or undefined (R-05). */
export function reviewNumber(name: string): number | undefined {
  const match = REVIEW_NAME.exec(name);
  return match === null ? undefined : Number.parseInt(match[1] ?? '', 10);
}

function lines(text: string): string[] {
  return text.replace(/\r\n/g, '\n').split('\n');
}

/** R-28: the first verdict line. A review file with none stops the command. */
export function readVerdict(text: string, path: string): Verdict {
  for (const line of lines(text)) {
    const match = VERDICT_LINE.exec(line);
    if (match !== null) {
      return match[1] === 'READY' ? 'READY' : 'NOT-READY';
    }
  }
  throw new RecordFormatError(path, 1, 'review file has no **Verdict:** READY or NOT-READY line');
}

/** R-29: the first word after `**Reviewer:**`, which must be a slug (NFR8.4). */
export function readReviewer(text: string, path: string): string {
  const all = lines(text);
  for (let index = 0; index < all.length; index += 1) {
    const match = REVIEWER_LINE.exec(all[index] ?? '');
    if (match !== null) {
      const reviewer = match[1] ?? '';
      if (!isSlug(reviewer)) {
        throw new RecordFormatError(
          path,
          index + 1,
          `reviewer ${JSON.stringify(reviewer)} is not a lower-case slug`,
        );
      }
      return reviewer;
    }
  }
  throw new RecordFormatError(path, 1, 'review file has no **Reviewer:** line');
}

/**
 * `readLaps(reviews, events, step)`: one lap per review file in number order.
 * Lap n's time is the n-th `review-completed` event of the step's stage and
 * Unit. When the counts differ, every lap gets a null time and a notice.
 */
export function readLaps(
  reviews: readonly ReviewFile[],
  events: readonly RecordEvent[],
  step: LapStep,
): Parsed<LapFact[]> {
  const ordered = [...reviews].sort((a, b) => a.number - b.number);
  const times = events
    .filter(
      (event) =>
        event.type === 'review-completed' && event.stage === step.stage && event.unit === step.unit,
    )
    .map((event) => event.at);
  const notices: Notice[] = [];
  const matched = times.length === ordered.length;
  if (!matched && ordered.length > 0) {
    notices.push({
      path: step.recordPath,
      reason: `review times do not match review files for ${step.stepKey} (${times.length} events, ${ordered.length} files)`,
    });
  }
  const result = ordered.map((review, index) => ({
    lapRef: `${step.stepKey}/lap-${index + 1}`,
    stepKey: step.stepKey,
    lap: index + 1,
    verdict: readVerdict(review.text, review.path),
    reviewer: readReviewer(review.text, review.path),
    at: matched ? (times[index] ?? null) : null,
    reviewHref: review.path,
  }));
  return { result, notices };
}
