import { describe, expect, it } from 'vitest';
import { matrixFor, project } from '../../src/lib/diagrams/camera.ts';
import { endOnScreen, glide, looseLine } from '../../src/lib/diagrams/loose.ts';
import {
  ballPoints,
  checkAt,
  curlUnder,
  frontOf,
  grown,
  KNOTS,
  nameLean,
  NARROW_WIDTH,
  onRing,
  reaches,
  sceneShift,
  sceneView,
  spoolPoints,
  stepSeconds,
  strandPoint,
  turnTo,
} from '../../src/lib/diagrams/scene.ts';
import { STILL_SCREEN, stillPicture } from '../../src/lib/diagrams/still.ts';
import { buildThread } from '../../src/lib/diagrams/thread.ts';
import { SCENE_STEPS } from './scene-steps.ts';

// Work scene design: "The scene", "One loop" and "Honesty rules".

const thread = buildThread(SCENE_STEPS);
/** As many loops as a real build has, so the ring has its real shape. */
const MANY = Array.from({ length: 5 }, () => SCENE_STEPS).flat();
const build = buildThread(MANY);
const WIDE = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

describe('the balls of thread', () => {
  it('are one line each, wound at their own size', () => {
    for (const { size, turns } of KNOTS) {
      const ball = ballPoints(size, turns);
      expect(ball.length).toBe(spoolPoints(size, turns).length);
      for (const point of ball) expect(Math.hypot(...point)).toBeCloseTo(size);
    }
  });

  it('stand inside the ring, clear of each other', () => {
    for (const { at, size } of KNOTS) {
      expect(Math.hypot(at[0], at[2]) + size).toBeLessThan(0.75);
      const others = KNOTS.filter((one) => one.at !== at);
      for (const other of others) {
        const away = Math.hypot(at[0] - other.at[0], at[2] - other.at[2]);
        expect(away).toBeGreaterThan(size + other.size);
      }
    }
  });
});

describe('reaches', () => {
  it('sends the writer, then one strand for each check in its own colour', () => {
    const found = reaches(SCENE_STEPS, thread, 1);
    expect(found.map((one) => [one.from, one.ink])).toEqual([
      ['orchestrator', 'line'],
      ['architecture-reviewer', 'bad'],
      ['architecture-reviewer', 'bad'],
      ['architecture-reviewer', 'good'],
    ]);
    const times = found.map((one) => one.begin);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    const curls = thread.curls.filter((curl) => curl.step === 1);
    expect(found.slice(1).map((one) => one.point)).toEqual(curls.map((curl) => curl.at));
  });

  it('sends Oskari only to a result they approved, at that approval', () => {
    const gold = SCENE_STEPS.map((_, index) =>
      reaches(SCENE_STEPS, thread, index).filter((one) => one.from === 'oskari'),
    );
    expect(gold.map((found) => found.length)).toEqual(
      SCENE_STEPS.map((step) => (step.approved ? 1 : 0)),
    );
    expect(gold.flat().map((one) => one.point)).toEqual(thread.approvals);
  });

  it('sends nobody the record does not name, and nobody for no step', () => {
    expect(reaches(SCENE_STEPS, thread, 2).map((one) => one.from)).not.toContain('orchestrator');
    const unnamed = SCENE_STEPS.map((step) => ({
      ...step,
      checks: step.checks.map((check) => ({ ...check, by: null })),
    }));
    expect(reaches(unnamed, thread, 1)).toHaveLength(1);
    expect(reaches(SCENE_STEPS, thread, 99)).toEqual([]);
  });

  it('has every strand out before the replay moves on', () => {
    SCENE_STEPS.forEach((step, index) => {
      for (const one of reaches(SCENE_STEPS, thread, index)) {
        expect(grown(stepSeconds(step), one.begin)).toBe(1);
      }
      expect(checkAt(step.checks.length)).toBeLessThan(stepSeconds(step));
    });
    expect(grown(0, 1)).toBe(0);
  });
});

describe('strands and turning', () => {
  it('run from one place to the other and rise between them', () => {
    const [a, b] = [
      [0, 0, 0],
      [2, 0, 0],
    ] as const;
    expect(strandPoint(a, b, 0)).toEqual([0, 0, 0]);
    expect(strandPoint(a, b, 1)).toEqual([2, 0, 0]);
    expect(strandPoint(a, b, 0.5)[1]).toBeGreaterThan(0.2);
  });

  it('turn the short way round', () => {
    expect(turnTo(0.1, 2 * Math.PI)).toBeCloseTo(-0.1);
    expect(turnTo(2 * Math.PI, 0.1)).toBeCloseTo(0.1);
    expect(turnTo(1, 2)).toBeCloseTo(1);
  });

  it('bring the step to the front, and the camera shows it there', () => {
    for (const screen of [WIDE, PHONE]) {
      MANY.forEach((_, index) => {
        const spin = frontOf(build, index);
        const curl = build.curls.find((one) => one.step === index)!;
        const spot = onRing(build, curl.at, spin);
        expect(spot[2]).toBeGreaterThan(0);
        const view = sceneView(build.ring, screen, 1, build.spans[index]!.width);
        const [x, y, depth] = project(matrixFor(view, screen, sceneShift(screen, 1)), spot, screen);
        expect(depth).toBeGreaterThan(0);
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(screen.width);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(screen.height);
      });
    }
    expect(frontOf(thread, 99)).toBeCloseTo(0);
    expect(onRing(thread, 1e6, 1)).toEqual([0, 0, 0]);
  });

  it('stands exactly where the still picture stands before the script starts', () => {
    const matrix = matrixFor(
      sceneView(thread.ring, STILL_SCREEN, 0, 0),
      STILL_SCREEN,
      sceneShift(STILL_SCREEN, 0),
    );
    const [x, y] = project(matrix, thread.points[0]!, STILL_SCREEN);
    const drawn = stillPicture(thread, 'scene')
      .lines.map((line) => line.d)
      .join('');
    expect(drawn).toContain(`${Math.round(x)} ${Math.round(y)}`);
    expect(stillPicture(thread).lines).not.toEqual(stillPicture(thread, 'scene').lines);
  });
});

describe('a narrow screen', () => {
  it('has no words beside the ring, and leans two names outwards', () => {
    expect(sceneShift({ width: NARROW_WIDTH, height: 800 }, 0)[0]).toBe(0);
    expect(sceneShift({ width: NARROW_WIDTH + 1, height: 800 }, 0)[0]).toBeGreaterThan(0);
    expect(nameLean('product-lead', PHONE)).toBeGreaterThan(0.5);
    expect(nameLean('architecture-reviewer', PHONE)).toBeLessThan(0.5);
    expect(nameLean('oskari', PHONE)).toBe(0.5);
    expect(nameLean('product-lead', WIDE)).toBe(0.5);
  });
});

describe('curlUnder', () => {
  const matrix = matrixFor(sceneView(thread.ring, WIDE, 0, 0), WIDE, sceneShift(WIDE, 0));

  it('finds the curl under a place, and none on empty ground', () => {
    const [x, y] = project(matrix, thread.points[thread.curls[3]!.from]!, WIDE);
    expect(curlUnder(thread, matrix, WIDE, [x, y], 22)).toBe(3);
    expect(curlUnder(thread, matrix, WIDE, [2, 2], 22)).toBe(-1);
  });
});

describe('the loose thread', () => {
  const spots = (d: string) =>
    [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((pair) => [Number(pair[1]), Number(pair[2])]);

  it.each([
    ['wide', false, 210],
    ['narrow', true, 36],
  ])('is one line through every topic: %s', (_name, narrow, width) => {
    const line = looseLine([60, 500, 900], 1400, narrow);
    expect(line.width).toBe(width);
    expect(line.d.match(/M/g)).toHaveLength(1);
    const ys = spots(line.d).map((spot) => spot[1]!);
    expect(Math.min(...ys)).toBeLessThan(30);
    expect(Math.max(...ys)).toBeGreaterThan(1300);
    expect(Math.max(...ys)).toBeLessThanOrEqual(1400);
  });

  it('curls at a topic: the line goes back up there', () => {
    const ys = spots(looseLine([200], 900, false).d).map((spot) => spot[1]!);
    const back = ys.findIndex((y, at) => at > 0 && y < ys[at - 1]!);
    expect(ys[back]).toBeGreaterThan(150);
    expect(ys[back]).toBeLessThan(320);
  });

  it.each([true, false])('is drawn evenly down to where its end hangs (narrow: %s)', (narrow) => {
    const line = looseLine([60, 500, 900], 1400, narrow);
    const rows = Array.from({ length: 1401 }, (_, row) => line.outAt(row));
    expect(rows[0]).toBe(0);
    expect(rows[1400]).toBeCloseTo(line.total);
    expect(line.outAt(-50)).toBe(0);
    expect(line.outAt(9999)).toBeCloseTo(line.total);
    const steps = rows.slice(1).map((length, row) => length - rows[row]!);
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(0);
    // A curl never appears all at once.
    expect(Math.max(...steps.slice(130, 1270))).toBeLessThan(narrow ? 5 : 9);
  });

  it('comes in short pieces that join end to end', () => {
    const { pieces, total } = looseLine([60, 500, 900], 1400, true);
    expect(pieces[0]!.from).toBe(0);
    expect(pieces.at(-1)!.to).toBeCloseTo(total);
    pieces.slice(1).forEach((piece, at) => {
      const before = pieces[at]!;
      expect(piece.from).toBe(before.to);
      const start = spots(piece.upTo(piece.to))[0];
      expect(spots(before.upTo(before.to)).at(-1)).toEqual(start);
    });
    const { from, to, upTo } = pieces[3]!;
    expect(spots(upTo(from))).toHaveLength(1);
    expect(spots(upTo((from + to) / 2)).length).toBeLessThan(spots(upTo(to)).length);
  });

  it('hangs in the middle of a phone screen until the page runs out', () => {
    expect(endOnScreen(800, 5000, true)).toBe(400);
    expect(endOnScreen(800, 5000, false)).toBe(520);
    expect(endOnScreen(800, 100, true)).toBe(700);
    expect(endOnScreen(800, 0, true)).toBe(800);
    expect(endOnScreen(800, -30, true)).toBe(800);
  });

  it('glides after a flick and lands exactly', () => {
    let out = 0;
    out = glide(out, 1000, 0.016, true);
    // Never faster than a reader can follow.
    expect(out).toBeGreaterThan(15);
    expect(out).toBeLessThan(25);
    for (let frame = 0; frame < 180; frame += 1) out = glide(out, 1000, 0.016, true);
    expect(out).toBe(1000);
    expect(glide(1000, 0, 0.016, false)).toBeLessThan(1000);
  });
});
