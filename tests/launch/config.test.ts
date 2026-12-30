import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import config from '../../vitest.config.ts';

// The U9 wiring: one script that nothing on a push runs (BR1.1, NFR10.38), and
// the two coverage floors (NFR10.47).

// The exact pattern of infrastructure-design/cicd-pipeline.md.
const RUNS_LAUNCH = /\b(?:run|bun)\s+(?:-\S+\s+)*['"]?launch(?![\w:-])|scripts[\\/]launch(?![\w-])/;

const WORKFLOWS = '.github/workflows';
const FLOORS = ['src/lib/launch/**', 'scripts/launch/**'];

type Thresholds = Record<string, number | { lines?: number } | undefined>;

const scripts = (
  JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> }
).scripts;

/** Which of the given globs lack an 80% line floor; empty when none do. */
function floorProblems(thresholds: Thresholds): string[] {
  return FLOORS.filter((glob) => {
    const entry = thresholds[glob];
    return typeof entry !== 'object' || (entry.lines ?? 0) < 80;
  });
}

describe('the launch command (NFR10.38)', () => {
  it('is exactly one script', () => {
    expect(scripts.launch).toBe('bun scripts/launch/run.ts');
  });

  it('is run by no other script', () => {
    const others = Object.entries(scripts).filter(([name]) => name !== 'launch');
    expect(others.length).toBeGreaterThan(0);
    expect(others.filter(([, line]) => RUNS_LAUNCH.test(line))).toEqual([]);
  });

  it('is run by no workflow and not by the host build', () => {
    const files = readdirSync(WORKFLOWS);
    expect(files).toEqual(expect.arrayContaining(['check.yml', 'profile.yml']));
    expect(
      files.filter((file) => RUNS_LAUNCH.test(readFileSync(`${WORKFLOWS}/${file}`, 'utf8'))),
    ).toEqual([]);
    const vercel = JSON.parse(readFileSync('vercel.json', 'utf8')) as { buildCommand: string };
    expect(vercel.buildCommand).not.toMatch(RUNS_LAUNCH);
  });

  it.each([
    'bun run launch',
    'bun launch',
    'npm run launch',
    'bun run --silent launch',
    'bun run "launch"',
    'bun scripts/launch/run.ts',
    'scripts\\launch\\run.ts',
  ])('is seen in: %s', (line) => {
    expect(line).toMatch(RUNS_LAUNCH);
  });

  it.each([
    'relaunch',
    'chromium.launch()',
    'jobs:\n  launch:\n    runs-on: ubuntu-latest',
    'tags: [launch]',
    '# the site launch is by hand',
    'bun run launch-notes',
    'bun run launch:notes',
    'scripts/launch-notes.ts',
  ])('is not seen in: %s', (line) => {
    expect(line).not.toMatch(RUNS_LAUNCH);
  });
});

describe('the coverage floors (NFR10.47)', () => {
  it('hold both U9 folders at 80% lines', () => {
    const coverage = config.test?.coverage as { thresholds?: Thresholds } | undefined;
    expect(floorProblems(coverage?.thresholds ?? {})).toEqual([]);
  });

  it('report a floor of 79 and a missing floor', () => {
    expect(floorProblems({ 'src/lib/launch/**': { lines: 79 } })).toEqual(FLOORS);
    expect(floorProblems({ 'src/lib/launch/**': { lines: 80 } })).toEqual(['scripts/launch/**']);
  });
});
