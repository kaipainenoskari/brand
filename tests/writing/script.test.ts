import { describe, expect, it, vi } from 'vitest';
import { main, type CheckOutput } from '../../scripts/writing-check.ts';

const FIXTURES = 'tests/fixtures/writing';
const termsFile = `${FIXTURES}/terms.yaml`;

function capture(): CheckOutput & { lines: Record<'warn' | 'error' | 'log', string[]> } {
  const lines = { warn: [] as string[], error: [] as string[], log: [] as string[] };
  return {
    lines,
    warn: vi.fn((line: string) => lines.warn.push(line)),
    error: vi.fn((line: string) => lines.error.push(line)),
    log: vi.fn((line: string) => lines.log.push(line)),
  };
}

describe('writing:check main()', () => {
  it('exits 0 on the ok fixture, printing each warning as a writing: line', async () => {
    const out = capture();
    expect(await main(`${FIXTURES}/ok`, { termsFile }, out)).toBe(0);
    expect(out.lines.warn).toHaveLength(5);
    expect(out.lines.warn.every((line) => line.startsWith('writing: '))).toBe(true);
    expect(out.lines.warn.filter((line) => line.startsWith('writing: draft at '))).toHaveLength(2);
    expect(out.lines.log).toEqual([
      'writing:check: 2 guide(s), 3 note(s), 5 warning(s), no fatal issue',
    ]);
    expect(out.lines.error).toEqual([]);
  });

  it('exits 1 on the broken fixture, printing every fatal issue and a count', async () => {
    const out = capture();
    expect(await main(`${FIXTURES}/broken`, { termsFile }, out)).toBe(1);
    const last = out.lines.error.at(-1) ?? '';
    const count = Number(/(\d+) fatal issue/.exec(last)?.[1]);
    expect(count).toBeGreaterThan(20);
    expect(out.lines.error).toHaveLength(count + 1);
    expect(out.lines.error.some((line) => line.includes('unknown-key.md tags: '))).toBe(true);
    expect(out.lines.warn).toEqual([]);
  });

  it('exits 1 when the term list cannot be read', async () => {
    const out = capture();
    expect(await main(`${FIXTURES}/ok`, { termsFile: `${FIXTURES}/none.yaml` }, out)).toBe(1);
    expect(out.lines.error[0]).toMatch(/none\.yaml: cannot read the term list/);
  });
});
