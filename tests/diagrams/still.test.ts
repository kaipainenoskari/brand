import { describe, expect, it } from 'vitest';
import { stillPicture } from '../../src/lib/diagrams/still.ts';
import { buildThread } from '../../src/lib/diagrams/thread.ts';
import { STEPS } from './thread-steps.ts';

const still = stillPicture(buildThread(STEPS));
const count = (text: string, letter: string) => text.split(letter).length - 1;

describe('the still picture', () => {
  it('draws every curl once, as passed or open', () => {
    const curls = still.lines.filter((line) => line.kind !== 'thread');
    expect(curls.reduce((sum, line) => sum + count(line.d, 'M'), 0)).toBe(14);
    const open = still.lines.filter((line) => line.kind === 'open');
    expect(open.reduce((sum, line) => sum + count(line.d, 'M'), 0)).toBe(1);
  });

  it('puts a dot on each check that found problems and each approval', () => {
    expect(count(still.problems, 'M')).toBe(3);
    expect(count(still.approvals, 'M')).toBe(2);
  });

  it('stays inside its own picture', () => {
    const numbers = still.lines.flatMap((line) =>
      [...line.d.matchAll(/(-?\d+) (-?\d+)/g)].map((pair) => [Number(pair[1]), Number(pair[2])]),
    );
    expect(numbers.length).toBeGreaterThan(100);
    for (const [x, y] of numbers) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(still.width);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(still.height);
    }
  });

  it('uses a handful of elements, however many checks there are', () => {
    expect(still.lines.length).toBeLessThanOrEqual(6);
  });

  it('draws nothing for an empty thread', () => {
    expect(stillPicture(buildThread([]))).toMatchObject({ lines: [], problems: '', approvals: '' });
  });
});
