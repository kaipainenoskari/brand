import { describe, expect, it } from 'vitest';
import { loadReceiptsExport } from '../../src/lib/receipts/load.ts';
import {
  loadStepLines,
  parseStepLines,
  problemLineWarnings,
  stepLineFor,
  stepLineWarnings,
} from '../../src/lib/site/step-lines.ts';
import { SiteError } from '../../src/lib/site/types.ts';

const FIXTURES = 'tests/fixtures/site';

async function loadError(path: string): Promise<SiteError> {
  try {
    await loadStepLines(path);
  } catch (error) {
    if (error instanceof SiteError) {
      return error;
    }
    throw error;
  }
  throw new Error(`${path} loaded without an error`);
}

describe('loadStepLines', () => {
  it('loads a valid file', async () => {
    const lines = await loadStepLines(`${FIXTURES}/step-lines.yaml`);
    expect(lines.story).toEqual(['The first story paragraph.', 'The second story paragraph.']);
    expect(lines.units).toEqual({ 'u1-demo': 'Demo piece' });
    expect(lines.lines['ideation/intent-capture#1']).toBe('Settled who the site is for.');
  });

  it('reads a missing file as empty', async () => {
    expect(await loadStepLines(`${FIXTURES}/no-such-file.yaml`)).toEqual({
      story: [],
      units: {},
      lines: {},
      problems: {},
    });
  });

  it('refuses bad YAML, naming the file', async () => {
    const error = await loadError(`${FIXTURES}/step-lines-bad-yaml.yaml`);
    expect(error.problems[0]?.file).toBe(`${FIXTURES}/step-lines-bad-yaml.yaml`);
    expect(error.message).toContain('not valid YAML');
  });

  it('refuses an unknown top-level key', async () => {
    const error = await loadError(`${FIXTURES}/step-lines-unknown-key.yaml`);
    expect(error.message).toContain('headline');
  });

  it('refuses a two-line value, naming the field path', async () => {
    const error = await loadError(`${FIXTURES}/step-lines-two-line.yaml`);
    expect(error.problems).toEqual([
      expect.objectContaining({
        field: 'lines.ideation/intent-capture#1',
        message: 'must be one line',
      }),
    ]);
  });

  it('refuses a line of 101 characters', async () => {
    const error = await loadError(`${FIXTURES}/step-lines-long.yaml`);
    expect(error.problems[0]?.message).toBe('must be at most 100 characters');
  });

  it('accepts a line of exactly 100 characters', () => {
    const line = 'x'.repeat(100);
    expect(parseStepLines('f.yaml', `lines:\n  a#1: ${line}\n`).lines['a#1']).toBe(line);
  });

  it('reads an empty file as empty', () => {
    expect(parseStepLines('f.yaml', '')).toEqual({ story: [], units: {}, lines: {}, problems: {} });
  });
});

describe('stepLineWarnings', () => {
  it('warns on a missing line, a draft line and an unknown step key', async () => {
    const lines = await loadStepLines(`${FIXTURES}/step-lines.yaml`);
    const exported = await loadReceiptsExport(`${FIXTURES}/receipts.json`);
    expect(stepLineWarnings(lines, exported.timeline)).toEqual([
      'site: no step line for ideation/rough-mockups#2 in src/data/step-lines.yaml',
      'site: draft step line for construction/u1-demo/functional-design#1 in src/data/step-lines.yaml',
      'site: no step line for construction/u1-demo/code-generation#1 in src/data/step-lines.yaml',
      'site: step line for unknown step ideation/unknown-stage#1',
    ]);
  });

  it('draws a draft line as missing', async () => {
    const lines = await loadStepLines(`${FIXTURES}/step-lines.yaml`);
    expect(stepLineFor(lines, 'construction/u1-demo/functional-design#1')).toBeNull();
    expect(stepLineFor(lines, 'ideation/rough-mockups#2')).toBeNull();
    expect(stepLineFor(lines, 'ideation/rough-mockups#1')).toBe('Sketched the pages.');
  });
});

describe('problemLineWarnings', () => {
  const lines = parseStepLines(
    'f.yaml',
    'problems:\n  a#1/lap-1: It broke.\n  a#1/lap-2: Old line.\n  gone#1/lap-1: Nowhere.\n',
  );
  const laps = [
    { lapRef: 'a#1/lap-1', verdict: 'NOT-READY' as const },
    { lapRef: 'a#1/lap-2', verdict: 'READY' as const },
    { lapRef: 'b#1/lap-1', verdict: 'NOT-READY' as const },
  ];

  it('warns on a failed check without a line, and on a line without a failed check', () => {
    expect(problemLineWarnings(lines, laps, 'f.yaml')).toEqual([
      'site: no problem line for b#1/lap-1 in f.yaml',
      'site: problem line for a#1/lap-2, which found no problems or is unknown',
      'site: problem line for gone#1/lap-1, which found no problems or is unknown',
    ]);
  });

  it('is quiet when every failed check has its line', () => {
    const one = parseStepLines('f.yaml', 'problems:\n  a#1/lap-1: It broke.\n');
    expect(problemLineWarnings(one, laps.slice(0, 2))).toEqual([]);
  });
});

describe('the real step-lines file', () => {
  it('loads, gives no warning against the export and holds no digit in a line', async () => {
    const lines = await loadStepLines();
    const exported = await loadReceiptsExport();
    expect(stepLineWarnings(lines, exported.timeline)).toEqual([]);
    expect(problemLineWarnings(lines, exported.laps)).toEqual([]);
    const { story, units, lines: steps, problems } = lines;
    const values = [story, units, steps, problems].flatMap((part) => Object.values(part));
    expect(values.length).toBeGreaterThan(0);
    for (const value of values) {
      expect(/\d/.test(value), value).toBe(false);
    }
  });
});
