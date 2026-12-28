import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import config from '../../vitest.config.ts';

// The U8 wiring in package.json and vitest.config.ts (u8 NFR10.26, NFR10.30).

interface PackageJson {
  scripts: Record<string, string>;
}

const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as PackageJson;

type Thresholds = Record<string, number | { lines?: number } | undefined>;

const U8_FLOORS = ['src/lib/linkedin/**', 'scripts/linkedin/**', 'src/lib/text/**'];
const U7_FLOORS = ['src/lib/github/**', 'scripts/github/**'];

/** What is wrong with a `check` script for U8; empty when nothing is. */
function checkProblems(check: string): string[] {
  const steps = check.split('&&').map((step) => step.trim());
  const at = steps.indexOf('bun run linkedin:check');
  if (at === -1) {
    return ['check does not run bun run linkedin:check'];
  }
  if (steps[at - 1] !== 'bun run profile:check') {
    return ['bun run linkedin:check does not come directly after bun run profile:check'];
  }
  return [];
}

/** Which of the given globs lack an 80% line floor; empty when none do. */
function floorProblems(thresholds: Thresholds, globs: readonly string[]): string[] {
  return globs.filter((glob) => {
    const entry = thresholds[glob];
    return typeof entry !== 'object' || (entry.lines ?? 0) < 80;
  });
}

function thresholds(): Thresholds {
  const coverage = config.test?.coverage as { thresholds?: Thresholds } | undefined;
  return coverage?.thresholds ?? {};
}

describe('package.json (NFR10.26)', () => {
  it('runs linkedin:check directly after profile:check in check', () => {
    expect(checkProblems(pkg.scripts.check ?? '')).toEqual([]);
  });

  it('has the three U8 scripts', () => {
    expect(pkg.scripts.linkedin).toBe('bun scripts/linkedin/render.ts');
    expect(pkg.scripts['linkedin:check']).toBe('bun scripts/linkedin/render.ts --check');
    expect(pkg.scripts['linkedin:published']).toBe('bun scripts/linkedin/published.ts');
  });

  it('reports a check with linkedin:check missing or misplaced', () => {
    expect(checkProblems('bun run profile:check && bun run typecheck')).toEqual([
      'check does not run bun run linkedin:check',
    ]);
    expect(
      checkProblems('bun run profile:check && bun run typecheck && bun run linkedin:check'),
    ).toEqual(['bun run linkedin:check does not come directly after bun run profile:check']);
    expect(checkProblems('bun run linkedin:check')).toEqual([
      'bun run linkedin:check does not come directly after bun run profile:check',
    ]);
  });
});

describe('vitest.config.ts (NFR10.30)', () => {
  it('holds the three U8 folders and both U7 folders at 80% lines', () => {
    const current = thresholds();
    expect(floorProblems(current, U8_FLOORS)).toEqual([]);
    expect(floorProblems(current, U7_FLOORS)).toEqual([]);
    expect(current.lines).toBe(80);
  });

  it('reports a floor of 79 and a missing floor', () => {
    expect(
      floorProblems({ 'src/lib/linkedin/**': { lines: 79 } }, ['src/lib/linkedin/**']),
    ).toEqual(['src/lib/linkedin/**']);
    expect(floorProblems({}, ['src/lib/text/**'])).toEqual(['src/lib/text/**']);
    expect(floorProblems({ 'src/lib/text/**': 80 }, ['src/lib/text/**'])).toEqual([
      'src/lib/text/**',
    ]);
  });
});
