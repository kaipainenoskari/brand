import { add, scale, unit, type Vec } from './vec.ts';

/**
 * The thread (home loop story design, "Shape and story"): one closed line
 * round a base ring that throws one outward curl for every recorded check,
 * in the order the steps ran. A bigger curl is a review that lists more
 * findings. Pure; the browser script and the still picture both draw it.
 */

export interface ThreadCheck {
  passed: boolean;
  findings: number;
  /** The review's address: a path the page joins to its record base. */
  review: string;
}

export interface ThreadStep {
  part: string;
  name: string;
  /** True only for a step that ended with Oskari's recorded approval. */
  approved: boolean;
  checks: readonly ThreadCheck[];
}

export interface Curl {
  /** The step's index in the steps the thread was built from. */
  step: number;
  /** The check's place in its step, from 0. */
  check: number;
  passed: boolean;
  findings: number;
  radius: number;
  /** The first point of the curl and the first one after it. */
  from: number;
  to: number;
  /** The point where the check happens. */
  at: number;
  /** For a check that found problems: the point of the later check that passed, or null. */
  resolvedAt: number | null;
}

export interface PartMark {
  name: string;
  at: Vec;
  out: Vec;
}

export interface Thread {
  points: readonly Vec[];
  curls: readonly Curl[];
  /** The points where Oskari's approval is recorded. */
  approvals: readonly number[];
  parts: readonly PartMark[];
  /** The base ring's radius. */
  ring: number;
  /** Where each step starts on the ring, and how much of it the step takes. */
  spans: readonly { start: number; width: number }[];
}

/** The points of one curl. */
export const CURL_POINTS = 112;
const STEP_GAP = 0.5;
const PART_GAP = 1.5;
const SMOOTHING = 14;
/** How far a part's name stands outside the ring. */
const NAME_DISTANCE = 7.6;

export const curlRadius = (findings: number): number => 1.3 + 0.5 * Math.sqrt(findings);
const curlPitch = (findings: number): number => 0.26 + 0.215 * curlRadius(findings);

/** The ring's own point, outward direction and running direction at `u` along it. */
export function ringFrame(ring: number, u: number): { at: Vec; out: Vec; along: Vec } {
  const angle = u / ring;
  const [s, c] = [Math.sin(angle), Math.cos(angle)];
  return { at: [ring * s, 0, ring * c], out: [s, 0, c], along: [c, 0, -s] };
}

/** The two directions a curl turns in: away from the ring, and across it. */
export function curlAxes(out: Vec, along: Vec): { away: Vec; side: Vec } {
  return {
    away: unit(add(out, [0, 1, 0], 0.18)),
    side: unit(add(scale(along, 0.72), [0, 1, 0], 0.7)),
  };
}

/** Each point moves towards the middle of its neighbours. In plain numbers: there are about 11,000 of them. */
function* smooth(points: Vec[]): Generator<void, Vec[]> {
  let current = Float64Array.from(points.flat());
  let next = current.slice();
  for (let round = 0; round < SMOOTHING; round += 1) {
    for (let index = 3; index < current.length - 3; index += 1) {
      const own = current[index] ?? 0;
      const middle = ((current[index - 3] ?? 0) + (current[index + 3] ?? 0)) / 2;
      next[index] = own + (middle - own) * 0.6;
    }
    [current, next] = [next, current];
    yield;
  }
  return points.map((_, index): Vec => [
    current[index * 3] ?? 0,
    current[index * 3 + 1] ?? 0,
    current[index * 3 + 2] ?? 0,
  ]);
}

/** The whole thread at once. */
export function buildThread(steps: readonly ThreadStep[]): Thread {
  const parts = threadInParts(steps);
  for (;;) {
    const { done, value } = parts.next();
    if (done === true) return value;
  }
}

/** The same thread, with a pause after every short part, for a page that must stay quick. */
export function* threadInParts(steps: readonly ThreadStep[]): Generator<void, Thread> {
  const spans: { start: number; width: number }[] = [];
  let length = 0;
  steps.forEach((step, index) => {
    const width = step.checks.reduce((sum, check) => sum + curlPitch(check.findings), 0);
    spans.push({ start: length, width });
    length += width + STEP_GAP;
    if (steps[index + 1]?.part !== step.part) length += PART_GAP;
  });
  const ring = length / (2 * Math.PI);

  const points: Vec[] = [];
  const curls: Curl[] = [];
  const approvals: number[] = [];
  for (const [index, step] of steps.entries()) {
    let u = spans[index]?.start ?? 0;
    step.checks.forEach((check, place) => {
      const radius = curlRadius(check.findings);
      const pitch = curlPitch(check.findings);
      const from = points.length;
      for (let k = 0; k < CURL_POINTS; k += 1) {
        const t = k / CURL_POINTS;
        const turn = 2 * Math.PI * t;
        const base = ringFrame(ring, u + t * pitch);
        const { away, side } = curlAxes(base.out, base.along);
        points.push(
          add(add(base.at, away, radius * (1 - Math.cos(turn))), side, radius * Math.sin(turn)),
        );
      }
      const { passed, findings } = check;
      const at = from + CURL_POINTS / 2;
      const to = from + CURL_POINTS;
      curls.push({
        step: index,
        check: place,
        passed,
        findings,
        radius,
        from,
        to,
        at,
        resolvedAt: null,
      });
      u += pitch;
    });
    const from = points.length;
    const end = spans[index + 1]?.start ?? length;
    const count = Math.max(14, Math.round((end - u) * 24));
    for (let k = 0; k < count; k += 1) {
      points.push(ringFrame(ring, u + ((end - u) * k) / count).at);
    }
    if (step.approved) approvals.push(from + (count >> 1));
    yield;
  }
  if (points[0] !== undefined) points.push(points[0]);

  curls.forEach((curl, index) => {
    if (curl.passed) return;
    const later = curls.find((other, at) => at > index && other.step === curl.step && other.passed);
    if (later !== undefined) curl.resolvedAt = later.at;
  });

  const parts = [...new Set(steps.map((step) => step.part))].map((name): PartMark => {
    const own = spans.filter((_, index) => steps[index]?.part === name);
    const first = own[0]?.start ?? 0;
    const last = own.at(-1);
    const middle = ringFrame(ring, (first + (last?.start ?? 0) + (last?.width ?? 0)) / 2);
    return { name, at: add(middle.at, middle.out, NAME_DISTANCE), out: middle.out };
  });

  return { points: yield* smooth(points), curls, approvals, parts, ring, spans };
}

/** A check that found problems and was never followed by one that passed. */
export function staysOpen(curl: Pick<Curl, 'passed' | 'resolvedAt'>): boolean {
  return !curl.passed && curl.resolvedAt === null;
}

/** The thread's steps as the page carries them: short keys, one list per step. */
export type ThreadData = [
  part: string,
  name: string,
  approved: 0 | 1,
  checks: [passed: 0 | 1, findings: number, review: string][],
][];

export function packSteps(steps: readonly ThreadStep[]): ThreadData {
  return steps.map((step) => [
    step.part,
    step.name,
    step.approved ? 1 : 0,
    step.checks.map((check) => [check.passed ? 1 : 0, check.findings, check.review]),
  ]);
}

export function unpackSteps(data: ThreadData): ThreadStep[] {
  return data.map(([part, name, approved, checks]) => ({
    part,
    name,
    approved: approved === 1,
    checks: checks.map(([passed, findings, review]) => ({
      passed: passed === 1,
      findings,
      review,
    })),
  }));
}
