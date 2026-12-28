import { afterEach, describe, expect, it, vi } from 'vitest';
import { getSiteData } from '../../src/lib/site/data.ts';
import { collected, resetCollector } from '../../src/lib/site/shown.ts';

// getWriting reads `astro:content`, which only exists inside an Astro build;
// here it is the same loader over the real files.
vi.mock('../../src/lib/writing/build.ts', async () => {
  const { loadWriting } = await import('../../src/lib/writing/load.ts');
  return { getWriting: () => loadWriting(process.cwd()) };
});

/*
 * The build's glue (logical-components "Site data glue"): one load of the real
 * site data per process, its warnings printed once, and the proof context set
 * for `shown()`.
 */

afterEach(() => {
  vi.restoreAllMocks();
  resetCollector();
});

describe('getSiteData', () => {
  it('loads the real data once, prints its warnings once and sets the proof context', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    resetCollector();
    const first = getSiteData();
    const second = getSiteData();
    expect(second).toBe(first);
    const data = await first;
    expect(collected().context?.exported).toBe(data.exported);
    expect(collected().context?.commit).toBe(data.commit);
    expect(data.exported.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(data.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(data.index.stepByKey.size).toBe(data.exported.timeline.length);
    const printed = warn.mock.calls.length;
    await getSiteData();
    expect(warn.mock.calls.length).toBe(printed);
  }, 60_000);
});
