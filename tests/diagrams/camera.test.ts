import { describe, expect, it } from 'vitest';
import {
  cameraStops,
  focusPoint,
  isPhone,
  lean,
  matrixFor,
  project,
  shiftFor,
  spun,
  turned,
  viewAt,
  wholeDistance,
} from '../../src/lib/diagrams/camera.ts';
import { buildThread } from '../../src/lib/diagrams/thread.ts';
import { FOCUS, STEPS } from './thread-steps.ts';

const thread = buildThread(STEPS);
const stops = cameraStops(thread, FOCUS);
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

describe('the camera', () => {
  it.each([
    ['desktop', DESKTOP],
    ['phone', PHONE],
  ])('fits every point of the thread on a %s at the end of the story', (_name, screen) => {
    const view = viewAt(stops, thread.ring, screen, 1);
    const matrix = matrixFor(view, screen, shiftFor(screen, view.far));
    for (const point of thread.points) {
      const [x, y] = project(matrix, point, screen);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(screen.width);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(screen.height);
    }
  });

  it('starts close to the one step and ends far back', () => {
    const near = viewAt(stops, thread.ring, DESKTOP, 0);
    const far = viewAt(stops, thread.ring, DESKTOP, 1);
    expect(near.distance).toBeLessThan(far.distance);
    expect([near.far, far.far]).toEqual([0, 1]);
    expect(far.distance).toBeCloseTo(wholeDistance(thread.ring, DESKTOP));
    expect(near.target).toEqual(focusPoint(thread, FOCUS));
  });

  it('holds still outside the story, before 0 and after 1', () => {
    expect(viewAt(stops, thread.ring, DESKTOP, 2)).toEqual(viewAt(stops, thread.ring, DESKTOP, 1));
    expect(viewAt(stops, thread.ring, DESKTOP, -1)).toEqual(viewAt(stops, thread.ring, DESKTOP, 0));
  });

  it('refuses to look at nothing', () => {
    expect(() => viewAt([], 10, DESKTOP, 0.5)).toThrow('at least two stops');
  });

  it('puts the target in the middle of the screen, moved by the shift', () => {
    const view = viewAt(stops, thread.ring, DESKTOP, 0);
    const [x, y, away] = project(matrixFor(view, DESKTOP, [0, 0]), view.target, DESKTOP);
    expect([x, y]).toEqual([expect.closeTo(720, 1), expect.closeTo(450, 1)]);
    expect(away).toBeCloseTo(view.distance, 3);
    const moved = project(matrixFor(view, DESKTOP, [0.5, 0]), view.target, DESKTOP);
    expect(moved[0]).toBeCloseTo(1080, 1);
  });

  it('leans towards the pointer without changing the distance', () => {
    const view = viewAt(stops, thread.ring, DESKTOP, 0);
    expect(lean(view, 1, 0).direction).not.toEqual(view.direction);
    expect(lean(view, 1, 1).distance).toBe(view.distance);
  });

  it('turns the picture as it would turn the thread', () => {
    const view = viewAt(stops, thread.ring, DESKTOP, 1);
    const matrix = matrixFor(view, DESKTOP, [0, 0]);
    const point = thread.points[300]!;
    const a = project(spun(matrix, 0.7), point, DESKTOP);
    const b = project(matrix, turned(point, 0.7), DESKTOP);
    a.forEach((value, index) => expect(value).toBeCloseTo(b[index]!, 1));
  });

  it('counts 700 pixels as a phone and 701 as not', () => {
    expect([isPhone({ width: 700, height: 1 }), isPhone({ width: 701, height: 1 })]).toEqual([
      true,
      false,
    ]);
    expect(shiftFor(PHONE, 0)).toEqual([0, 0.32]);
  });
});
