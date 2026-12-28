import { describe, expect, it } from 'vitest';
import { pathsFor, runPublished, runRender } from './harness.ts';

/**
 * NFR5.26: the U8 commands read no environment, so they behave the same
 * with an empty one. `process.env` is swapped for `{}` and always put back.
 */

const FULL = { brand: 'full', writing: 'full' } as const;

async function withEmptyEnv<T>(action: () => Promise<T>): Promise<T> {
  const saved = process.env;
  process.env = {};
  try {
    return await action();
  } finally {
    process.env = saved;
  }
}

describe('the U8 commands with an empty environment (NFR5.26)', () => {
  it('render, check and mark published all succeed', async () => {
    const saved = process.env;
    const results = await withEmptyEnv(async () => {
      const render = await runRender([], FULL);
      const check = await runRender(['--check'], { ...FULL, files: render.files });
      const published = await runPublished([], FULL, () => new Date(2027, 0, 15, 12, 0));
      return { render, check, published };
    });
    expect(process.env).toBe(saved);
    expect(results.render.code).toBe(0);
    expect(results.check.code).toBe(0);
    expect(results.published.code).toBe(0);
    expect(results.published.files.text(pathsFor(FULL).snapshot)).toContain('"version": 1');
  });

  it('puts process.env back after a failing command too', async () => {
    const saved = process.env;
    const failed = await withEmptyEnv(() => runRender(['--check'], FULL));
    expect(failed.code).toBe(1);
    expect(process.env).toBe(saved);
  });

  it('puts process.env back when the action throws', async () => {
    const saved = process.env;
    await expect(withEmptyEnv(() => Promise.reject(new Error('boom')))).rejects.toThrow('boom');
    expect(process.env).toBe(saved);
  });
});
