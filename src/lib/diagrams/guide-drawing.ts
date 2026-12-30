import { GENERAL_AGENT_GRAPH } from './general.ts';
import { ballPoints, spoolPoints } from './scene.ts';

/**
 * The guides' own drawings (reading pages design): one thread that goes round
 * once for the work that failed and once for the fix, and the agents as balls
 * of thread. Role names only, never a number from the record. Pure.
 */

export type LoopInk = 'lead' | 'work' | 'bad' | 'good' | 'gold';

export interface LoopDrawing {
  viewBox: readonly [number, number];
  /** The pieces of one thread, in the order it is pulled. */
  pieces: readonly { d: string; ink: LoopInk }[];
}

const TURN = 2 * Math.PI;
/** Where the thread starts to curl, how far each curl moves on, and its size. */
const CURL = { x: 150, y: 355, step: 225, wide: 118, high: 150 };

/** The thread after `turns` times round: level at the foot of every curl, so the pieces join smoothly. */
export function curlPoint(turns: number): [number, number] {
  return [
    CURL.x + turns * CURL.step + CURL.wide * Math.sin(turns * TURN),
    CURL.y - CURL.high * (1 - Math.cos(turns * TURN)),
  ];
}

const line = (points: readonly (readonly [number, number])[]): string =>
  `M${points.map((point) => point.map((value) => value.toFixed(1)).join(' ')).join('L')}`;

const half = (from: number): string =>
  line(Array.from({ length: 61 }, (_, index) => curlPoint(from + index / 120)));

export function loopDrawing(): LoopDrawing {
  const [x, y] = curlPoint(2);
  return {
    viewBox: [760, 420],
    pieces: [
      { d: `M0 385C50 385 90 ${CURL.y} ${CURL.x} ${CURL.y}`, ink: 'lead' },
      { d: half(0), ink: 'work' },
      { d: half(0.5), ink: 'bad' },
      { d: half(1), ink: 'work' },
      { d: half(1.5), ink: 'good' },
      { d: `M${x} ${y}C${x + 60} ${y} 700 345 760 322`, ink: 'gold' },
    ],
  };
}

export interface Knot {
  name: string;
  x: number;
  y: number;
  r: number;
  d: string;
}

export interface WebDrawing {
  viewBox: readonly [number, number];
  knots: readonly Knot[];
  /** One strand for each line of the graph, by the places of its two ends in `knots`. */
  strands: readonly { d: string; ends: readonly [number, number] }[];
}

/** How far the shared record's spool is tipped towards the reader. */
const TIP = 0.5;

/** A ball of thread, or a spool of it, drawn flat about a point. */
export function woundPath(x: number, y: number, r: number, turns: number, spool = false): string {
  const wound = spool ? spoolPoints(r * 0.92, turns) : ballPoints(r, turns);
  const flat = wound.map(([a, b, depth], index): [number, number] => {
    if (spool) return [a, b * Math.cos(TIP) - depth * Math.sin(TIP)];
    // The ball rolls over once as it is wound, so its outline comes out round.
    const roll = (index / wound.length) * Math.PI;
    return [a * Math.cos(roll) - b * Math.sin(roll), a * Math.sin(roll) + b * Math.cos(roll)];
  });
  return line(flat.map(([a, b]) => [x + a, y - b] as const));
}

/** The graph's knots, in the order of `GENERAL_AGENT_GRAPH`: lead, agents, record. */
const PLACES = [
  [380, 80, 48],
  [130, 235, 36],
  [380, 235, 36],
  [630, 235, 36],
  [380, 392, 36],
] as const;

export function webDrawing(): WebDrawing {
  const { lead, agents, record, lines } = GENERAL_AGENT_GRAPH;
  const names = [lead, ...agents, record];
  const knots = names.map((name, index): Knot => {
    const [x, y, r] = PLACES[index] ?? [0, 0, 0];
    return { name, x, y, r, d: woundPath(x, y, r, index === 0 ? 9 : 7, name === record) };
  });
  const strands = lines.flatMap(({ from, to }) => {
    const ends = [names.indexOf(from), names.indexOf(to)] as const;
    const [a, b] = [knots[ends[0]], knots[ends[1]]];
    if (a === undefined || b === undefined) return [];
    // The strand straight down from lead to record goes round the agent between them.
    const bend = from === lead && to === record ? 260 : 0;
    const middle = `${(a.x + b.x) / 2 + bend} ${(a.y + b.y) / 2 + 18}`;
    return [{ d: `M${a.x} ${a.y}Q${middle} ${b.x} ${b.y}`, ends }];
  });
  return { viewBox: [760, 460], knots, strands };
}
