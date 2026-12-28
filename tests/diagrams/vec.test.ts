import { describe, expect, it } from 'vitest';
import { add, cross, dot, ease, mix, mixVec, unit, unitClamp } from '../../src/lib/diagrams/vec.ts';

describe('vectors', () => {
  it('mixes, adds and turns', () => {
    expect(mix(2, 4, 0.5)).toBe(3);
    expect(mixVec([0, 0, 0], [2, 4, 6], 0.5)).toEqual([1, 2, 3]);
    expect(add([1, 1, 1], [1, 2, 3], 2)).toEqual([3, 5, 7]);
    expect(cross([1, 0, 0], [0, 1, 0])).toEqual([0, 0, 1]);
    expect(dot([1, 2, 3], [4, 5, 6])).toBe(32);
  });

  it('makes a unit vector, and leaves zero at zero', () => {
    expect(unit([0, 3, 4])).toEqual([0, 0.6000000000000001, 0.8]);
    expect(unit([0, 0, 0])).toEqual([0, 0, 0]);
  });

  it('clamps and eases between 0 and 1', () => {
    expect([unitClamp(-1), unitClamp(0.4), unitClamp(9)]).toEqual([0, 0.4, 1]);
    expect([ease(0), ease(0.5), ease(1)]).toEqual([0, 0.5, 1]);
    expect(ease(0.1)).toBeLessThan(0.1);
  });
});
