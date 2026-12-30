import { describe, expect, it } from 'vitest';
import { GENERAL_AGENT_GRAPH, LOOP_MOMENTS } from '../../src/lib/diagrams/general.ts';
import {
  curlPoint,
  loopDrawing,
  webDrawing,
  woundPath,
} from '../../src/lib/diagrams/guide-drawing.ts';
import { AT_OPENING, drawn, follow, pulledOut } from '../../src/lib/diagrams/pull.ts';

// The guides' drawings (reading pages design).

const pairs = (d: string): [number, number][] =>
  [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);

describe('the loop drawing', () => {
  const { pieces, viewBox } = loopDrawing();

  it('is one unbroken thread that turns red, then green, then gold', () => {
    expect(pieces.map((piece) => piece.ink)).toEqual([
      'lead',
      'work',
      'bad',
      'work',
      'good',
      'gold',
    ]);
    // Every piece after the lead-in is one of the named moments.
    expect(pieces).toHaveLength(LOOP_MOMENTS.length + 1);
    for (let at = 1; at < pieces.length; at += 1) {
      const [x, y] = pairs(pieces[at - 1]!.d).at(-1)!;
      const [a, b] = pairs(pieces[at]!.d)[0]!;
      expect(Math.hypot(a - x, b - y), `piece ${at}`).toBeLessThan(0.2);
    }
  });

  it('is level where each curl begins, so no corner shows', () => {
    for (const turns of [0, 1, 2]) {
      const [x, y] = curlPoint(turns);
      const [a, b] = curlPoint(turns + 0.001);
      expect(Math.abs((b - y) / (a - x))).toBeLessThan(0.01);
    }
  });

  it('stays inside its picture', () => {
    for (const [x, y] of pieces.flatMap((piece) => pairs(piece.d))) {
      expect(x >= 0 && x <= viewBox[0] && y >= 0 && y <= viewBox[1], `${x} ${y}`).toBe(true);
    }
  });
});

describe('the agent drawing', () => {
  const { knots, strands, viewBox } = webDrawing();

  it('has a knot for every name and a strand for every line of the graph', () => {
    const { lead, agents, record, lines } = GENERAL_AGENT_GRAPH;
    expect(knots.map((knot) => knot.name)).toEqual([lead, ...agents, record]);
    expect(strands.map(({ ends }) => ends.map((end) => knots[end]!.name))).toEqual(
      lines.map((line) => [line.from, line.to]),
    );
  });

  it('keeps every knot inside the picture and apart from the others', () => {
    knots.forEach((a, index) => {
      expect(a.x - a.r).toBeGreaterThanOrEqual(0);
      expect(a.y - a.r).toBeGreaterThanOrEqual(0);
      expect(a.x + a.r).toBeLessThanOrEqual(viewBox[0]);
      expect(a.y + a.r).toBeLessThanOrEqual(viewBox[1]);
      for (const b of knots.slice(index + 1)) {
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r + 30);
      }
    });
  });

  it('winds a ball that is round and never larger than its size', () => {
    const points = pairs(woundPath(100, 100, 40, 7)).map(([x, y]) => [x - 100, y - 100] as const);
    for (const [x, y] of points) expect(Math.hypot(x, y)).toBeLessThanOrEqual(40.2);
    // In every direction the thread comes close to the outline.
    for (let angle = 0; angle < 360; angle += 15) {
      const [c, s] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
      expect(Math.max(...points.map(([x, y]) => x * c + y * s)), `${angle}`).toBeGreaterThan(37);
    }
  });
});

describe('pulling the thread', () => {
  const place = { opening: true, scrolled: 0, room: 2000, screen: 900, top: 200, height: 400 };

  it('opens a guide at the found problem and ends with all of it out', () => {
    expect(pulledOut(place)).toBe(AT_OPENING);
    expect(pulledOut({ ...place, scrolled: 200 })).toBeGreaterThan(AT_OPENING);
    expect(pulledOut({ ...place, scrolled: 900 * 0.45 })).toBe(1);
  });

  it('shows all of it at the end of a short page, and on a page that cannot scroll', () => {
    expect(pulledOut({ ...place, room: 100, scrolled: 100 })).toBe(1);
    expect(pulledOut({ ...place, room: 0 })).toBe(1);
  });

  it('on the Guides page, follows the picture up the screen', () => {
    const row = { ...place, opening: false };
    /** The page scrolled so that the drawing's middle is this far down the screen. */
    const middleAt = (part: number) => {
      const top = 900 * part - row.height / 2;
      return pulledOut({ ...row, room: 4000, scrolled: 2000, top });
    };
    expect(middleAt(1.2)).toBe(0);
    // Still being drawn at the middle of the screen, and whole a little above it.
    expect(middleAt(0.5)).toBeGreaterThan(0.6);
    expect(middleAt(0.5)).toBeLessThan(0.9);
    expect(middleAt(0.37)).toBe(1);
  });

  it('on the Guides page, is drawn by scrolling even when it starts high up', () => {
    const row = { ...place, opening: false, top: 100, room: 3000 };
    expect(pulledOut(row)).toBeLessThan(0.75);
    expect(pulledOut({ ...row, scrolled: 320, top: -220 })).toBe(1);
    // A page that ends first still shows all of it.
    expect(pulledOut({ ...row, room: 0 })).toBe(1);
    expect(pulledOut({ ...row, room: 60, scrolled: 60, top: 40 })).toBe(1);
  });

  it('follows a flick at a speed the eye can follow, and lands exactly', () => {
    let out = follow(0, 1, 0.016);
    expect(out).toBeLessThan(0.02);
    for (let frame = 0; frame < 150; frame += 1) out = follow(out, 1, 0.016);
    expect(out).toBe(1);
  });

  it('gives each piece its share, in order', () => {
    expect(drawn([10, 20, 30], 0)).toEqual([0, 0, 0]);
    expect(drawn([10, 20, 30], 0.25)).toEqual([10, 5, 0]);
    expect(drawn([10, 20, 30], 1)).toEqual([10, 20, 30]);
  });
});
