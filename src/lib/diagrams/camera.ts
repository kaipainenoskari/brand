import { curlAxes, curlRadius, ringFrame, type Thread } from './thread.ts';
import { add, cross, dot, ease, mix, mixVec, scale, unit, unitClamp, type Vec } from './vec.ts';

/**
 * The story's camera (home loop story design, "What the visitor gets"): close
 * on one step, then back until the whole thread fits. Pure: progress and
 * screen size in, a view and a matrix out.
 */

export interface View {
  target: Vec;
  /** From the target towards the camera. */
  direction: Vec;
  distance: number;
  /** 0 beside the one step, 1 with the whole thread in view. */
  far: number;
}

interface CameraStop {
  progress: number;
  target: Vec;
  direction: Vec;
  /** Null for the whole-thread view, whose distance follows the screen. */
  distance: number | null;
}

/** A 4 by 4 matrix, column by column, as WebGL reads it. */
export type Matrix = Float32Array;

export interface Screen {
  width: number;
  height: number;
}

export const PHONE_WIDTH = 700;
export const isPhone = (screen: Screen): boolean => screen.width <= PHONE_WIDTH;

const HALF_ANGLE = Math.tan((35 * Math.PI) / 360);
const UP: Vec = [0, 1, 0];
const WHOLE: Vec = unit([0.1, 0.9, 0.5]);
/** Where the camera leaves the one step for the whole thread. */
const LEAVE = 0.73;

/** The middle of a step's first curl: what the story looks at. */
export function focusPoint(thread: Thread, focus: number): Vec {
  const span = thread.spans[focus] ?? { start: 0, width: 0 };
  const frame = ringFrame(thread.ring, span.start + span.width / 2);
  const first = thread.curls.find((curl) => curl.step === focus);
  return add(frame.at, curlAxes(frame.out, frame.along).away, first?.radius ?? curlRadius(0));
}

export function cameraStops(thread: Thread, focus: number): CameraStop[] {
  const span = thread.spans[focus] ?? { start: 0, width: 0 };
  const { out, along } = ringFrame(thread.ring, span.start + span.width / 2);
  const middle = focusPoint(thread, focus);
  const across = unit(cross(curlAxes(out, along).side, out));
  const face = dot(across, UP) > 0 ? across : scale(across, -1);
  const from = (turn: number, outward: number, up: number): Vec =>
    unit(add(add(add(face, along, turn), out, outward), UP, up));
  const ahead = ringFrame(thread.ring, span.start + 9);
  const whole = { target: [0, 0, 0] as const, direction: WHOLE, distance: null };
  return [
    { progress: 0, target: middle, direction: from(0.55, 0.35, 0), distance: 12.9 },
    { progress: 0.13, target: middle, direction: from(0.3, 0.2, 0), distance: 11.4 },
    {
      progress: 0.3,
      target: add(middle, along, -0.5),
      direction: from(0.05, 0.12, 0),
      distance: 10.4,
    },
    { progress: 0.45, target: middle, direction: from(-0.25, 0.1, 0.05), distance: 10.8 },
    {
      progress: 0.58,
      target: add(middle, along, 0.6),
      direction: from(-0.6, 0.1, 0.1),
      distance: 11.7,
    },
    {
      progress: LEAVE,
      target: add(ahead.at, ahead.out, 1.6),
      direction: from(-0.5, 0.9, 0.5),
      distance: 25.5,
    },
    { progress: 0.92, ...whole },
    { progress: 1, ...whole },
  ];
}

/** The distance at which the whole thread fits the screen. */
export function wholeDistance(ring: number, screen: Screen): number {
  const phone = isPhone(screen);
  const room = Math.min(1, (screen.width / screen.height) * (phone ? 1 : 0.8));
  return ((ring + (phone ? 5.5 : 9.6)) / (HALF_ANGLE * room)) * (phone ? 1 : 0.93);
}

export function viewAt(
  stops: readonly CameraStop[],
  ring: number,
  screen: Screen,
  progress: number,
): View {
  const last = stops.length - 1;
  const next = Math.max(
    1,
    stops.findIndex((stop, index) => index > 0 && progress <= stop.progress),
  );
  const b = stops[progress > (stops[last]?.progress ?? 1) ? last : next];
  const a = stops[next - 1];
  if (a === undefined || b === undefined) throw new Error('the camera needs at least two stops');
  const whole = wholeDistance(ring, screen);
  const t = ease(unitClamp((progress - a.progress) / (b.progress - a.progress || 1)));
  const away = ease(unitClamp((progress - LEAVE) / 0.19));
  // Close up, a phone stands further back so the whole curl fits its width.
  const nearness = isPhone(screen) ? 2.15 : 1.22;
  const distance = Math.exp(mix(Math.log(a.distance ?? whole), Math.log(b.distance ?? whole), t));
  return {
    target: mixVec(a.target, b.target, t),
    direction: unit(mixVec(a.direction, b.direction, t)),
    distance: distance * mix(nearness, 1, away),
    far: away,
  };
}

/**
 * The opening: one straight move in from the whole thread (`back` 1) to `near`
 * (`back` 0). The middle of the picture travels with the zoom, so nothing
 * swings across the screen on the way.
 */
export function openingView(near: View, whole: View, back: number): View {
  const distance = Math.exp(mix(Math.log(near.distance), Math.log(whole.distance), back));
  const travelled = (distance - near.distance) / (whole.distance - near.distance || 1);
  return {
    target: mixVec(near.target, whole.target, travelled),
    direction: unit(mixVec(near.direction, whole.direction, back)),
    distance,
    far: mix(near.far, whole.far, back),
  };
}

/** The same view, leaning towards the pointer: `x` and `y` between -1 and 1. */
export function lean(view: View, x: number, y: number): View {
  const amount = mix(0.16, 0.07, view.far);
  const right = unit(cross(UP, view.direction));
  return {
    ...view,
    direction: unit(add(add(view.direction, right, x * amount), UP, -y * amount)),
  };
}

/** How far the picture is moved to leave room for the words, in half screens. */
export function shiftFor(screen: Screen, far: number): [number, number] {
  return isPhone(screen) ? [0, 0.32] : [mix(0.32, 0, far), mix(0.06, 0.02, far)];
}

export function matrixFor(view: View, screen: Screen, shift: readonly [number, number]): Matrix {
  const back = view.direction;
  const eye = add(view.target, back, view.distance);
  const right = unit(cross(UP, back));
  const up = cross(back, right);
  const near = view.distance * 0.02;
  const farPlane = view.distance * 6 + 80;
  const focal = 1 / HALF_ANGLE;
  const aspect = screen.width / screen.height;
  const depth = (farPlane + near) / (near - farPlane);
  const depthShift = (2 * farPlane * near) / (near - farPlane);
  const matrix = new Float32Array(16);
  const column = (index: number, r: number, u: number, b: number, extra: number) => {
    const w = -b;
    matrix[index * 4] = (r * focal) / aspect + shift[0] * w;
    matrix[index * 4 + 1] = u * focal + shift[1] * w;
    matrix[index * 4 + 2] = b * depth + extra;
    matrix[index * 4 + 3] = w;
  };
  column(0, right[0], up[0], back[0], 0);
  column(1, right[1], up[1], back[1], 0);
  column(2, right[2], up[2], back[2], 0);
  column(3, -dot(right, eye), -dot(up, eye), -dot(back, eye), depthShift);
  return matrix;
}

/** A point turned about the ring's axis by `spin`. */
export function turned(point: Vec, spin: number): Vec {
  const [c, s] = [Math.cos(spin), Math.sin(spin)];
  return [point[0] * c + point[2] * s, point[1], -point[0] * s + point[2] * c];
}

/** The matrix with the thread turned by `spin` first. */
export function spun(matrix: Matrix, spin: number): Matrix {
  const [c, s] = [Math.cos(spin), Math.sin(spin)];
  const at = (index: number): number => matrix[index] ?? 0;
  return Float32Array.from({ length: 16 }, (_, index) => {
    const row = index % 4;
    if (index < 4) return at(row) * c - at(8 + row) * s;
    if (index >= 8 && index < 12) return at(row) * s + at(8 + row) * c;
    return at(index);
  });
}

/** Where a point lands on the screen, in pixels, and how far away it is. */
export function project(matrix: Matrix, point: Vec, screen: Screen): Vec {
  const row = (index: number): number =>
    (matrix[index] ?? 0) * point[0] +
    (matrix[4 + index] ?? 0) * point[1] +
    (matrix[8 + index] ?? 0) * point[2] +
    (matrix[12 + index] ?? 0);
  const w = row(3);
  return [((row(0) / w + 1) * screen.width) / 2, ((1 - row(1) / w) * screen.height) / 2, w];
}
