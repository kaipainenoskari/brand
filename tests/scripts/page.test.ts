import { afterEach, describe, expect, it, vi } from 'vitest';
import { fadeIn, inParts } from '../../src/scripts/page.ts';

describe('fading the moving picture in over the still one', () => {
  function start(calm: boolean) {
    const canvas = { style: { opacity: '' } };
    const names: string[] = [];
    const section = { classList: { add: (name: string) => names.push(name) } };
    const fade = fadeIn(canvas as unknown as HTMLElement, section as unknown as HTMLElement, calm);
    return { canvas, names, fade };
  }

  it('hides the unpainted canvas, then takes the still picture away once it is covered', () => {
    const { canvas, names, fade } = start(false);
    expect(canvas.style.opacity).toBe('0.000');
    fade(0.2);
    expect(Number(canvas.style.opacity)).toBeCloseTo(0.444);
    expect(names).toEqual([]);
    fade(0.3);
    fade(0.3);
    expect(canvas.style.opacity).toBe('1.000');
    expect(names).toEqual(['drawn']);
  });

  it('shows it at once for readers who want less motion', () => {
    const { canvas, names, fade } = start(true);
    fade(0);
    expect(canvas.style.opacity).toBe('1.000');
    expect(names).toEqual(['drawn']);
  });
});

describe('work in short parts', () => {
  afterEach(() => vi.unstubAllGlobals());

  function* count(to: number): Generator<void, number> {
    for (let done = 0; done < to; done += 1) yield;
    return to;
  }

  /** Runs `parts` parts that take `each` milliseconds, and counts the rests between them. */
  async function rests(parts: number, each: number) {
    let now = 0;
    let rested = 0;
    vi.stubGlobal('performance', { now: () => (now += each) });
    vi.stubGlobal('setTimeout', (then: () => void) => {
      rested += 1;
      queueMicrotask(then);
    });
    return { answer: await inParts(count(parts)), rested };
  }

  it('gives the answer and lets the page breathe on a slow computer', async () => {
    const { answer, rested } = await rests(10, 10);
    expect(answer).toBe(10);
    expect(rested).toBe(10);
  });

  it('does not wait when the work is quick', async () => {
    expect(await rests(10, 0.1)).toEqual({ answer: 10, rested: 0 });
  });

  it('passes a failure on, so the still picture stays', async () => {
    // eslint-disable-next-line require-yield
    function* broken(): Generator<void, never> {
      throw new Error('no thread');
    }
    await expect(inParts(broken())).rejects.toThrow('no thread');
  });
});
