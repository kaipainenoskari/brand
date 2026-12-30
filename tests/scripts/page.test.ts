import { describe, expect, it } from 'vitest';
import { fadeIn } from '../../src/scripts/page.ts';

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
    expect(canvas.style.opacity).toBe('0');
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
