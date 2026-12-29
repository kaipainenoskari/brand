import type { Matrix } from '../lib/diagrams/camera.ts';
import type { Vec } from '../lib/diagrams/vec.ts';
import { begin, BG, compiled, finish, HEAD } from './loop-gl.ts';

/**
 * Draws the scene's agents and the strands between them: thin round pieces of
 * thread on the ring's own canvas, laid afresh for every picture.
 */

export type Ink = readonly [number, number, number];

const VERTEX = `${HEAD}
layout(location=0) in vec2 corner;
layout(location=1) in vec3 a;
layout(location=2) in vec3 b;
layout(location=3) in vec4 ink;
layout(location=4) in float w;
uniform mat4 matrix; uniform vec2 res; uniform float ratio;
out vec2 at; flat out float len; flat out vec4 k;
void main() {
  vec4 A = matrix * vec4(a, 1), B = matrix * vec4(b, 1);
  if (A.w < .15 || B.w < .15) { gl_Position = vec4(2, 2, 2, 1); return; }
  vec2 pa = A.xy / A.w * res * .5, pb = B.xy / B.w * res * .5, d = pb - pa;
  float l = length(d);
  d = l > 1e-4 ? d / l : vec2(1, 0);
  vec2 n = vec2(-d.y, d.x);
  float r = min(max(w * ratio * .6, w * .05 * res.y / A.w), 12. * ratio);
  vec4 P = corner.x < 0. ? A : B;
  gl_Position = vec4(((corner.x < 0. ? pa : pb) + (d * corner.x + n * corner.y) * (r + 1.)) / (res * .5) * P.w, P.z, P.w);
  len = l / r;
  at = vec2(corner.x < 0. ? -(r + 1.) / r : len + (r + 1.) / r, corner.y * (r + 1.) / r);
  k = ink;
}`;

const FRAGMENT = `${HEAD}
in vec2 at; flat in float len; flat in vec4 k;
uniform vec3 bg;
out vec4 colour;
void main() {
  float e = length(vec2(at.x - clamp(at.x, 0., len), at.y)), aa = fwidth(e);
  float alpha = 1. - smoothstep(1. - aa, 1. + aa * .2, e);
  if (alpha < .02) discard;
  float h = sqrt(max(0., 1. - min(1., at.y * at.y)));
  colour = vec4(mix(bg, k.rgb * (.55 + .45 * h), k.a), alpha);
}`;

const ROW = 11;
/** More than the scene ever lays down; anything past it is left out. */
export const MOST_PIECES = 4000;

export interface Strands {
  clear(): void;
  piece(a: Vec, b: Vec, ink: Ink, alpha: number, width: number): void;
  paint(matrix: Matrix, ratio: number): void;
}

export interface StrandsStart {
  ready: () => Promise<void>;
  /** Throws when the shaders do not link. */
  create: () => Strands;
}

/** Starts the shaders. */
export function startStrands(canvas: HTMLCanvasElement): StrandsStart | null {
  const gl = canvas.getContext('webgl2');
  if (gl === null) return null;
  const started = begin(gl, VERTEX, FRAGMENT);
  return { ready: () => compiled(gl, [started]), create: () => createStrands(canvas, gl, started) };
}

function createStrands(
  canvas: HTMLCanvasElement,
  gl: WebGL2RenderingContext,
  started: WebGLProgram,
): Strands {
  const { program, at } = finish(gl, started);
  const shape = gl.createVertexArray();
  gl.bindVertexArray(shape);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const buffer = gl.createBuffer();
  const rows = new Float32Array(MOST_PIECES * ROW);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, rows.byteLength, gl.DYNAMIC_DRAW);
  for (const [place, size, start] of [
    [1, 3, 0],
    [2, 3, 3],
    [3, 4, 6],
    [4, 1, 10],
  ] as const) {
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, size, gl.FLOAT, false, ROW * 4, start * 4);
    gl.vertexAttribDivisor(place, 1);
  }
  let count = 0;
  return {
    clear() {
      count = 0;
    },
    piece(a, b, ink, alpha, width) {
      if (count >= MOST_PIECES || alpha < 0.01) return;
      rows.set([...a, ...b, ...ink, Math.min(1, alpha), width], count * ROW);
      count += 1;
    },
    paint(matrix, ratio) {
      gl.useProgram(program);
      gl.uniformMatrix4fv(at('matrix'), false, matrix);
      gl.uniform2f(at('res'), canvas.width, canvas.height);
      gl.uniform1f(at('ratio'), ratio);
      gl.uniform3f(at('bg'), ...BG);
      gl.bindVertexArray(shape);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, rows, 0, count * ROW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    },
  };
}
