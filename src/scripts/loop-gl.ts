import { rest } from './page.ts';
import type { Matrix } from '../lib/diagrams/camera.ts';
import type { Thread } from '../lib/diagrams/thread.ts';

/**
 * Draws the thread with WebGL 2 (home loop story design, "Drawing"): round
 * lines whose colour follows the light along the thread, and one bead for
 * every problem found and every approval. It decides nothing: the shape,
 * camera and timing come from src/lib/diagrams.
 */

export interface Frame {
  matrix: Matrix;
  /** How far along the thread the light has come, as a point index. */
  light: number;
  /** The camera's distance, for the fade at the back. */
  distance: number;
  /** Points `from` to `to` keep their colour; the rest is held back by `amount`. */
  hush: { from: number; to: number; amount: number };
  /** The chosen curl's points, or null. */
  chosen: { from: number; to: number } | null;
  /** Where words stand, in pixels from the bottom left: the lines fade behind it. */
  quiet: readonly [number, number, number, number];
  /** Device pixels per CSS pixel. */
  ratio: number;
  phone: boolean;
}

export interface Painter {
  resize(width: number, height: number): void;
  paint(frame: Frame): void;
}

/** The background, as the page's `--bg` on dark pages. */
export const BG = [0.043, 0.051, 0.063] as const;
const NEVER = 1e9;
export const HEAD = '#version 300 es\nprecision highp float;';

const LINE_VERTEX = `${HEAD}
layout(location=0) in vec2 corner;
layout(location=1) in vec3 a;
layout(location=2) in vec3 b;
layout(location=3) in vec2 along;
layout(location=4) in vec3 mark;
uniform mat4 matrix; uniform vec2 res; uniform float wide, thin, distance_; uniform vec2 chosen;
out vec2 at; out float point, depth; flat out vec3 marks; flat out float len, lit;
void main() {
  vec4 A = matrix * vec4(a, 1), B = matrix * vec4(b, 1);
  float near = .15;
  if (A.w < near && B.w < near) { gl_Position = vec4(2, 2, 2, 1); return; }
  if (A.w < near) A = mix(A, B, (near - A.w) / (B.w - A.w));
  if (B.w < near) B = mix(B, A, (near - B.w) / (A.w - B.w));
  vec2 pa = A.xy / A.w * res * .5, pb = B.xy / B.w * res * .5, d = pb - pa;
  float l = length(d);
  d = l > 1e-4 ? d / l : vec2(1, 0);
  vec2 n = vec2(-d.y, d.x);
  lit = along.x >= chosen.x && along.x < chosen.y ? 1. : 0.;
  vec4 P = corner.x < 0. ? A : B;
  float r = min(max(thin, wide * res.y / P.w) * (1. + lit * .9), res.y * .03);
  vec2 o = (d * corner.x + n * corner.y) * (r + 1.);
  gl_Position = vec4(((corner.x < 0. ? pa : pb) + o) / (res * .5) * P.w, P.z, P.w);
  len = l / r;
  at = vec2(corner.x < 0. ? -(r + 1.) / r : len + (r + 1.) / r, corner.y * (r + 1.) / r);
  point = corner.x < 0. ? along.x : along.y;
  marks = mark; depth = P.w / distance_;
}`;

// marks: the check's point, the point that resolves it, and 0 thread, 1 passed, 2 problems.
const LINE_FRAGMENT = `${HEAD}
in vec2 at; in float point, depth; flat in vec3 marks; flat in float len, lit;
uniform float light, soft, top; uniform vec3 bg, hush; uniform vec4 quiet;
out vec4 colour;
void main() {
  float e = length(vec2(at.x - clamp(at.x, 0., len), at.y)), aa = fwidth(e);
  float alpha = 1. - smoothstep(1. - aa, 1. + aa * .2, e);
  if (alpha < .02) discard;
  vec3 ink = vec3(.91, .918, .93), good = vec3(.36, .95, .77), bad = vec3(1., .478, .478), dim = vec3(.2, .235, .275);
  vec3 done = marks.z < .5 ? mix(ink, bg, .35)
    : marks.z < 1.5 ? mix(ink, good, smoothstep(0., 24., light - marks.x))
    : mix(ink, mix(bad, good, smoothstep(0., 26., light - marks.y)), smoothstep(0., 14., light - marks.x));
  vec3 k = mix(mix(dim, done, smoothstep(-.6, .6, light - point)), ink, lit);
  float h = sqrt(max(0., 1. - min(1., at.y * at.y)));
  k = k * (.5 + .5 * h) + .1 * pow(h, 14.);
  k = mix(k, bg, (1. - lit) * clamp((depth - .95) * .62, 0., .86));
  k = mix(k, bg, hush.z * (1. - step(hush.x, point) * step(point, hush.y)));
  vec2 g = max(max(quiet.xy - gl_FragCoord.xy, gl_FragCoord.xy - quiet.zw), 0.);
  k = mix(bg, k, mix(.1, 1., smoothstep(0., soft, length(g))));
  k = mix(k, bg, .75 * smoothstep(0., soft, gl_FragCoord.y - top));
  colour = vec4(k, alpha);
}`;

const BEAD_VERTEX = `${HEAD}
layout(location=0) in vec3 a;
layout(location=1) in vec2 kind;
uniform mat4 matrix; uniform vec2 res; uniform float light, distance_, small;
out float depth; flat out float gold;
void main() {
  vec4 P = matrix * vec4(a, 1);
  float on = smoothstep(0., 10., light - kind.x);
  gl_Position = P;
  gl_Position.z -= .004 * P.w;
  gl_PointSize = on < .01 || P.w < .15 ? 0. : min(max(small, .15 * res.y / P.w) * on * 2., 90.);
  depth = P.w / distance_; gold = kind.y;
}`;

const BEAD_FRAGMENT = `${HEAD}
in float depth; flat in float gold;
uniform vec3 bg;
out vec4 colour;
void main() {
  vec2 p = gl_PointCoord * 2. - 1.;
  float r = length(p), alpha = 1. - smoothstep(1. - fwidth(r) * 1.5, 1., r);
  if (alpha < .02) discard;
  vec3 k = gold < .5 ? vec3(1., .478, .478) : vec3(1., .82, .4);
  vec2 q = p + vec2(.25, .3);
  k *= .62 + .38 * sqrt(max(0., 1. - dot(q, q) * .6));
  colour = vec4(mix(k, bg, clamp((depth - 1.) * .5, 0., .8)), alpha);
}`;

export interface Program {
  program: WebGLProgram;
  at: (name: string) => WebGLUniformLocation | null;
}

/** Starts one program, without waiting for the graphics card. */
export function begin(gl: WebGL2RenderingContext, vertex: string, fragment: string): WebGLProgram {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (shader === null) throw new Error('the browser made no shader');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return program;
}

/**
 * Waits until the graphics card has done everything asked so far. Any question
 * before that would hold the whole page up, so this one asks a fence instead.
 */
async function caughtUp(gl: WebGL2RenderingContext): Promise<void> {
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  while (
    fence !== null &&
    !gl.isContextLost() &&
    gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED
  ) {
    await rest(15);
  }
}

/** Long enough for most computers to compile the shaders on the side. */
const COMPILING = 150;

/**
 * Waits for these programs in the background. The card links for good only when
 * a program is needed: checking it needs it, and asks nothing back.
 */
export async function compiled(
  gl: WebGL2RenderingContext,
  programs: readonly WebGLProgram[],
): Promise<void> {
  // Lets the browser compile next to its other work.
  gl.getExtension('KHR_parallel_shader_compile');
  await caughtUp(gl);
  await rest(COMPILING);
  for (const program of programs) gl.validateProgram(program);
  await caughtUp(gl);
}

/** The finished program; asking before it is ready would hold the page up. */
export function finish(gl: WebGL2RenderingContext, program: WebGLProgram): Program {
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`the thread's shaders did not link: ${gl.getProgramInfoLog(program) ?? ''}`);
  }
  const places = new Map<string, WebGLUniformLocation | null>();
  // Asked for now: after the first drawing, each question would wait for the graphics card.
  const count = Number(gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS));
  for (let index = 0; index < count; index += 1) {
    const name = gl.getActiveUniform(program, index)?.name;
    if (name !== undefined) places.set(name, gl.getUniformLocation(program, name));
  }
  const at = (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    return places.get(name) ?? null;
  };
  return { program, at };
}

/** One row per line piece: both ends, their point numbers, and its curl's marks. */
export function lineRows(thread: Thread): Float32Array<ArrayBuffer> {
  const pieces = thread.points.length - 1;
  const rows = new Float32Array(Math.max(0, pieces) * 11);
  let next = 0;
  for (let index = 0; index < pieces; index += 1) {
    while ((thread.curls[next]?.to ?? NEVER) <= index) next += 1;
    const curl = thread.curls[next];
    const inside = curl !== undefined && index >= curl.from ? curl : undefined;
    const marks =
      inside === undefined
        ? [0, NEVER, 0]
        : [inside.at, inside.resolvedAt ?? NEVER, inside.passed ? 1 : 2];
    const [a, b] = [thread.points[index], thread.points[index + 1]];
    if (a !== undefined && b !== undefined)
      rows.set([...a, ...b, index, index + 1, ...marks], index * 11);
  }
  return rows;
}

/** One row per bead: its place, its point number, and 1 for an approval. */
export function beadRows(thread: Thread): Float32Array<ArrayBuffer> {
  const bead = (point: number, gold: number) => [
    ...(thread.points[point] ?? [0, 0, 0]),
    point,
    gold,
  ];
  return new Float32Array([
    ...thread.curls.filter((curl) => !curl.passed).flatMap((curl) => bead(curl.at, 0)),
    ...thread.approvals.flatMap((point) => bead(point, 1)),
  ]);
}

export interface PainterStart {
  /** True when `create` will not make the page wait. */
  ready: () => Promise<void>;
  /** Throws when a shader does not link. */
  create: (thread: Thread) => Painter;
}

/**
 * Starts the graphics for this canvas, or null when the browser has no
 * WebGL 2. The shaders compile in the background where the browser can.
 */
export function startPainter(canvas: HTMLCanvasElement): PainterStart | null {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (gl === null) return null;
  const programs = [
    begin(gl, LINE_VERTEX, LINE_FRAGMENT),
    begin(gl, BEAD_VERTEX, BEAD_FRAGMENT),
  ] as const;
  return {
    ready: () => compiled(gl, programs),
    create: (thread) =>
      createPainter(canvas, gl, finish(gl, programs[0]), finish(gl, programs[1]), thread),
  };
}

function createPainter(
  canvas: HTMLCanvasElement,
  gl: WebGL2RenderingContext,
  line: Program,
  bead: Program,
  thread: Thread,
): Painter {
  const fill = (data: Float32Array<ArrayBuffer>) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  };
  const field = (place: number, size: number, row: number, start: number, each: number) => {
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, size, gl.FLOAT, false, row * 4, start * 4);
    gl.vertexAttribDivisor(place, each);
  };

  const lines = lineRows(thread);
  const lineShape = gl.createVertexArray();
  gl.bindVertexArray(lineShape);
  fill(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
  field(0, 2, 2, 0, 0);
  fill(lines);
  field(1, 3, 11, 0, 1);
  field(2, 3, 11, 3, 1);
  field(3, 2, 11, 6, 1);
  field(4, 3, 11, 8, 1);

  const beads = beadRows(thread);
  const beadShape = gl.createVertexArray();
  gl.bindVertexArray(beadShape);
  fill(beads);
  field(0, 3, 5, 0, 0);
  field(1, 2, 5, 3, 0);

  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  gl.clearColor(...BG, 1);

  return {
    resize(width, height) {
      // Setting a size clears the canvas even when it stays the same.
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
    },
    paint(frame) {
      const { ratio, phone, hush, chosen } = frame;
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const start = ({ program, at }: Program) => {
        gl.useProgram(program);
        gl.uniformMatrix4fv(at('matrix'), false, frame.matrix);
        gl.uniform2f(at('res'), canvas.width, canvas.height);
        gl.uniform1f(at('light'), frame.light);
        gl.uniform1f(at('distance_'), frame.distance);
        gl.uniform3f(at('bg'), ...BG);
      };
      start(line);
      gl.uniform1f(line.at('wide'), 0.062);
      gl.uniform1f(line.at('thin'), (phone ? 0.75 : 1.05) * ratio);
      gl.uniform1f(line.at('soft'), 90 * ratio);
      gl.uniform1f(line.at('top'), canvas.height - 110 * ratio);
      gl.uniform3f(line.at('hush'), hush.from, hush.to, hush.amount);
      gl.uniform2f(line.at('chosen'), chosen?.from ?? -9, chosen?.to ?? -9);
      const [left, bottom, right, top] = frame.quiet;
      gl.uniform4f(line.at('quiet'), left * ratio, bottom * ratio, right * ratio, top * ratio);
      gl.bindVertexArray(lineShape);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lines.length / 11);
      start(bead);
      gl.uniform1f(bead.at('small'), (phone ? 1.9 : 2.8) * ratio);
      gl.bindVertexArray(beadShape);
      gl.drawArrays(gl.POINTS, 0, beads.length / 5);
    },
  };
}
