/** Three-number vectors for the thread's shape and camera. Pure. */

export type Vec = readonly [number, number, number];

export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

export const mixVec = (a: Vec, b: Vec, t: number): Vec => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];

/** `a + b * k`. */
export const add = (a: Vec, b: Vec, k = 1): Vec => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k,
];

export const scale = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];

export const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** The unit vector of `a`; a zero vector stays zero. */
export const unit = (a: Vec): Vec => scale(a, 1 / (Math.hypot(...a) || 1));

/** `value` held between 0 and 1. */
export const unitClamp = (value: number): number => Math.min(1, Math.max(0, value));

/** Slow at both ends, for a `t` between 0 and 1. */
export const ease = (t: number): number => t * t * (3 - 2 * t);
