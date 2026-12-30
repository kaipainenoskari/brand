import { describe, expect, it } from 'vitest';
import { MOST_PIECES, startStrands } from '../../src/scripts/strands.ts';
import { fakeGl } from './fake-page.ts';

const canvas = (gl: unknown) =>
  ({ width: 10, height: 10, getContext: () => gl }) as unknown as HTMLCanvasElement;

describe('strands', () => {
  it('draw what was laid down, and start afresh after clear', () => {
    const counts: number[] = [];
    const { gl } = fakeGl();
    (gl as Record<string, unknown>)['drawArraysInstanced'] = (
      _mode: unknown,
      _first: number,
      _corners: number,
      count: number,
    ) => counts.push(count);
    const strands = startStrands(canvas(gl))!.create();
    const lay = (times: number, alpha = 1) => {
      for (let at = 0; at < times; at += 1) {
        strands.piece([0, 0, 0], [1, 1, 1], [1, 1, 1], alpha, 1);
      }
      strands.paint(new Float32Array(16), 1);
    };
    lay(3);
    lay(2);
    lay(5, 0);
    strands.clear();
    lay(1);
    lay(MOST_PIECES + 5);
    expect(counts).toEqual([3, 5, 5, 1, MOST_PIECES]);
  });

  it('are missing without WebGL 2, and say so when the shaders fail', () => {
    expect(startStrands(canvas(null))).toBeNull();
    const start = startStrands(canvas(fakeGl(false).gl))!;
    expect(start.create).toThrow();
  });
});
