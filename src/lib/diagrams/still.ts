import {
  cameraStops,
  matrixFor,
  project,
  shiftFor,
  viewAt,
  type Screen,
  type View,
} from './camera.ts';
import { sceneShift, sceneView } from './scene.ts';
import { staysOpen, type Curl, type Thread } from './thread.ts';

/**
 * The still picture of the whole thread: a few long SVG lines, projected with
 * the same camera as the moving one. It shows before the script starts, when
 * scripts or 3D graphics are missing, and in print. Pure.
 */

export interface StillLine {
  /** `thread` is the plain line; `far` lines are the ones at the back. */
  kind: 'thread' | 'passed' | 'open';
  far: boolean;
  d: string;
}

export interface Still {
  width: number;
  height: number;
  lines: StillLine[];
  /** Dots as zero-length strokes: where problems were found, and approvals. */
  problems: string;
  approvals: string;
}

export const STILL_SCREEN: Screen = { width: 1440, height: 900 };
/** Whose moving picture this one stands in for: the same camera, so nothing jumps between them. */
export type StillPlace = 'story' | 'scene';

function cameraOf(place: StillPlace, thread: Thread, screen: Screen): [View, [number, number]] {
  return place === 'scene'
    ? [sceneView(thread.ring, screen, 0, 0), sceneShift(screen, 0)]
    : [viewAt(cameraStops(thread, 0), thread.ring, screen, 1), shiftFor(screen, 1)];
}

/** One drawn point for every so many of the curl's own. */
const EVERY = 5;

export function stillPicture(
  thread: Thread,
  where: StillPlace = 'story',
  screen: Screen = STILL_SCREEN,
): Still {
  const [view, shift] = cameraOf(where, thread, screen);
  const matrix = matrixFor(view, screen, shift);
  const place = (index: number): string => {
    const point = thread.points[index];
    if (point === undefined) return '0 0';
    const [x, y] = project(matrix, point, screen);
    return `${Math.round(x)} ${Math.round(y)}`;
  };
  const depth = (index: number): number => {
    const point = thread.points[index];
    return point === undefined ? 0 : project(matrix, point, screen)[2];
  };

  const lines = new Map<string, StillLine>();
  const draw = (kind: StillLine['kind'], from: number, to: number) => {
    if (to <= from) return;
    const far = depth(from) > view.distance;
    const key = `${kind}${String(far)}`;
    const line = lines.get(key) ?? { kind, far, d: '' };
    const path: string[] = [];
    for (let index = from; index < to; index += EVERY) path.push(place(index));
    path.push(place(to));
    line.d += `M${path.join(' ')}`;
    lines.set(key, line);
  };

  let done = 0;
  for (const curl of thread.curls) {
    draw('thread', done, curl.from);
    draw(staysOpen(curl) ? 'open' : 'passed', curl.from, curl.to);
    done = curl.to;
  }
  draw('thread', done, thread.points.length - 1);

  const dots = (indices: readonly number[]) => indices.map((at) => `M${place(at)}h0`).join('');
  const found = thread.curls.filter((curl: Curl) => !curl.passed).map((curl) => curl.at);
  return {
    ...screen,
    lines: [...lines.values()],
    problems: dots(found),
    approvals: dots(thread.approvals),
  };
}
