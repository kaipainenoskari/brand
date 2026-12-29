import { project, turned, type Matrix, type Screen, type View } from './camera.ts';
import type { Thread, ThreadCheck, ThreadStep } from './thread.ts';
import { add, ease, mix, mixVec, unit, unitClamp, type Vec } from './vec.ts';

/**
 * The Work page's scene (work scene design, "The scene" and "One loop"): where
 * the agents stand inside the ring, when each one reaches out, and where the
 * camera is. Pure; src/scripts/scene.ts only draws what this file decides.
 */

export type KnotId =
  'orchestrator' | 'product-lead' | 'architecture-reviewer' | 'developer' | 'record' | 'oskari';

export interface SceneCheck extends ThreadCheck {
  /** The reviewer's ball of thread; null when the scene has none for that agent. */
  by: KnotId | null;
  /** The reviewer's name as the panel says it. */
  who: string;
  /** A finding's whole first sentence, or empty. */
  quote: string;
}

export interface SceneStep extends ThreadStep {
  line: string;
  /** Who did the step's work, from the record; null when the record names nobody. */
  writer: KnotId | null;
  /** How the step ended, in one or more sentences. */
  outcome: string;
  checks: readonly SceneCheck[];
}

export interface Knot {
  id: KnotId;
  /** The place and size, as parts of the ring's radius. */
  at: Vec;
  size: number;
  /** How often the thread goes round the ball. */
  turns: number;
}

export const KNOTS: readonly Knot[] = [
  { id: 'orchestrator', at: [0, 0.04, 0], size: 0.12, turns: 9 },
  { id: 'product-lead', at: [-0.52, 0, 0.1], size: 0.075, turns: 6 },
  { id: 'architecture-reviewer', at: [0.52, 0, 0.1], size: 0.085, turns: 7 },
  { id: 'developer', at: [0.44, 0, -0.36], size: 0.07, turns: 6 },
  { id: 'record', at: [-0.44, 0, -0.36], size: 0.07, turns: 7 },
  { id: 'oskari', at: [0, 0.03, -0.56], size: 0.06, turns: 5 },
];

const TURN = 2 * Math.PI;
const TURN_POINTS = 26;
const TILT = 0.42;

/** One long thread wound into a ball about the origin. */
export function ballPoints(size: number, turns: number): Vec[] {
  return Array.from({ length: turns * TURN_POINTS + 1 }, (_, index): Vec => {
    const t = index / (turns * TURN_POINTS);
    const [round, over] = [t * turns * TURN, t * TURN];
    const x = Math.cos(round);
    const y = Math.sin(round) * Math.cos(TILT);
    const z = Math.sin(round) * Math.sin(TILT);
    return [
      size * (x * Math.cos(over) + z * Math.sin(over)),
      size * y,
      size * (z * Math.cos(over) - x * Math.sin(over)),
    ];
  });
}

/** The shared record: the same thread on a spool. */
export function spoolPoints(size: number, turns: number): Vec[] {
  return Array.from({ length: turns * TURN_POINTS + 1 }, (_, index): Vec => {
    const round = (index / TURN_POINTS) * TURN;
    const height = (2 * index) / (turns * TURN_POINTS) - 1;
    return [size * Math.cos(round), size * height * 0.75, size * Math.sin(round)];
  });
}

// The replay of one step, in seconds.
const WRITE_AT = 0.05;
const FIRST_CHECK = 0.7;
const EACH_CHECK = 1.05;
const GROW = 0.55;

/** When check `index` of a step starts; one past the last check is when the outcome shows. */
export const checkAt = (index: number): number => FIRST_CHECK + index * EACH_CHECK;

export const stepSeconds = (step: Pick<ThreadStep, 'checks' | 'approved'>): number =>
  1.6 + step.checks.length * EACH_CHECK + (step.approved ? 0.8 : 0);

/** How much of a strand that starts at `begin` is out at `time`, 0 to 1. */
export const grown = (time: number, begin: number): number =>
  ease(unitClamp((time - begin) / GROW));

export interface Reach {
  from: KnotId;
  /** The point on the thread it reaches for. */
  point: number;
  ink: 'line' | 'good' | 'bad' | 'gold';
  begin: number;
}

/**
 * Who reaches out to step `index`, and when. Only what the record says: the
 * writer, one strand per check, and Oskari for a result they approved.
 */
export function reaches(steps: readonly SceneStep[], thread: Thread, index: number): Reach[] {
  const step = steps[index];
  const curls = thread.curls.filter((curl) => curl.step === index);
  const found: Reach[] = [];
  if (step === undefined) return found;
  const add = (
    from: KnotId | null,
    point: number | undefined,
    ink: Reach['ink'],
    begin: number,
  ) => {
    if (from !== null && point !== undefined) found.push({ from, point, ink, begin });
  };
  add(step.writer, curls[0]?.from, 'line', WRITE_AT);
  step.checks.forEach((check, at) =>
    add(check.by, curls[at]?.at, check.passed ? 'good' : 'bad', checkAt(at)),
  );
  if (step.approved) {
    const before = steps.slice(0, index).filter((one) => one.approved).length;
    add('oskari', thread.approvals[before], 'gold', checkAt(step.checks.length) + 0.1);
  }
  return found;
}

/** The strand from `a` to `b` rises over the ring's floor; `t` runs along it. */
export function strandPoint(a: Vec, b: Vec, t: number): Vec {
  const lift = Math.hypot(a[0] - b[0], a[2] - b[2]) * 0.34;
  const top = add(mixVec(a, b, 0.5), [0, lift, 0]);
  return mixVec(mixVec(a, top, t), mixVec(top, b, t), t);
}

/** The way round from one angle to another, never more than half a turn. */
export function turnTo(from: number, to: number): number {
  const away = (to - from) % TURN;
  return away > Math.PI ? away - TURN : away < -Math.PI ? away + TURN : away;
}

/** How far the ring is turned to bring step `index` to the front. */
export function frontOf(thread: Thread, index: number): number {
  const span = thread.spans[index] ?? { start: 0, width: 0 };
  return -(span.start + span.width / 2) / thread.ring;
}

/** Up to this width the words stand below the picture (scene.css has the same number). */
export const NARROW_WIDTH = 900;
export const isNarrow = (screen: Screen): boolean => screen.width <= NARROW_WIDTH;

/**
 * The camera: `near` is 0 for the whole build and 1 for one loop, `width` is
 * that loop's own width, and `born` runs 0 to 1 while the page opens.
 */
export function sceneView(
  ring: number,
  screen: Screen,
  near: number,
  width: number,
  born: number,
): View {
  const narrow = isNarrow(screen);
  const room = Math.min(1, (screen.width / screen.height) * (narrow ? 1 : 0.59));
  const whole = ((ring + (narrow ? 6 : 8)) / (0.3153 * room)) * (narrow ? 0.98 : 0.96);
  const close = ring * (narrow ? 2.95 : 2.6) + Math.max(0, width - 5) * 1.5;
  return {
    target: mixVec([0, 0, 0], [0, 0, ring * (narrow ? 0.3 : 0.42)], near),
    direction: unit(mixVec([0, 0.86, 0.62], [0, narrow ? 0.86 : 0.7, 1], near)),
    distance: Math.exp(mix(Math.log(whole), Math.log(close), near)) * (1 + (1 - ease(born)) * 0.35),
    far: 1 - near,
  };
}

/** How much of a name stands left of its ball: on a narrow screen the two reviewers' lean outwards. */
export function nameLean(id: KnotId, screen: Screen): number {
  if (!isNarrow(screen)) return 0.5;
  return id === 'product-lead' ? 0.8 : id === 'architecture-reviewer' ? 0.35 : 0.5;
}

/** How far the picture is moved to leave room for the words, in half screens. */
export const sceneShift = (screen: Screen, near: number): [number, number] =>
  isNarrow(screen) ? [0, mix(0.02, 0.1, near)] : [0.29, mix(0.12, 0.17, near)];

/** The curl nearest to a place on the screen, or -1 when none is within `reach` pixels. */
export function curlUnder(
  thread: Thread,
  matrix: Matrix,
  screen: Screen,
  [x, y]: readonly [number, number],
  reach: number,
): number {
  let best = -1;
  let distance = reach;
  thread.curls.forEach((curl, index) => {
    for (let at = curl.from; at < curl.to; at += 9) {
      const point = thread.points[at];
      if (point === undefined) continue;
      const [px, py] = project(matrix, point, screen);
      const away = Math.hypot(px - x, py - y);
      if (away < distance) [distance, best] = [away, index];
    }
  });
  return best;
}

/** A point of the thread after the ring has turned. */
export const onRing = (thread: Thread, point: number, spin: number): Vec =>
  turned(thread.points[point] ?? [0, 0, 0], spin);
