import { beforeAll, describe, expect, it } from 'vitest';
import { loadReceiptsExport } from '../../src/lib/receipts/load.ts';
import type { ReceiptsExport } from '../../src/lib/receipts/schema.ts';
import {
  longestCommonFolder,
  recordFolder,
  resolvedHref,
  resolveShownSource,
  sourceKey,
  type ShownSource,
} from '../../src/lib/receipts/shown.ts';

const R = 'tests/fixtures/record';
let exported: ReceiptsExport;

beforeAll(async () => {
  exported = await loadReceiptsExport('tests/fixtures/site/receipts.json');
});

describe('resolveShownSource: a match for each kind', () => {
  it.each<[string, ShownSource, { value: number; path: string; folder: boolean }]>([
    [
      'stages receipt',
      { kind: 'receipt', key: 'stages-done' },
      { value: 4, path: `${R}/aidlc-state.md`, folder: false },
    ],
    ['folder receipt', { kind: 'receipt', key: 'decisions' }, { value: 6, path: R, folder: true }],
    [
      'loop totals',
      { kind: 'loopTotals', name: 'checksFailed' },
      { value: 3, path: R, folder: true },
    ],
    [
      'step decisions',
      { kind: 'step', stepKey: 'ideation/rough-mockups#1', measure: 'decisions' },
      { value: 1, path: `${R}/ideation/rough-mockups`, folder: true },
    ],
    [
      'step reviews',
      { kind: 'step', stepKey: 'construction/u1-demo/functional-design#1', measure: 'reviews' },
      { value: 2, path: `${R}/construction/u1-demo/functional-design`, folder: true },
    ],
    [
      'step findings',
      { kind: 'step', stepKey: 'ideation/intent-capture#1', measure: 'findings' },
      { value: 2, path: `${R}/ideation/intent-capture`, folder: true },
    ],
    [
      'step settled',
      { kind: 'step', stepKey: 'ideation/intent-capture#1', measure: 'settled' },
      { value: 1, path: `${R}/ideation/intent-capture`, folder: true },
    ],
    [
      'step unsettled',
      { kind: 'step', stepKey: 'ideation/intent-capture#1', measure: 'unsettled' },
      { value: 1, path: `${R}/ideation/intent-capture`, folder: true },
    ],
    [
      'phase steps',
      { kind: 'group', phase: 'ideation', measure: 'steps' },
      { value: 3, path: `${R}/ideation`, folder: true },
    ],
    [
      'phase decisions',
      { kind: 'group', phase: 'ideation', measure: 'decisions' },
      { value: 3, path: `${R}/ideation`, folder: true },
    ],
    [
      'unit findings',
      { kind: 'group', phase: 'construction', unit: 'u1-demo', measure: 'findings' },
      { value: 2, path: `${R}/construction/u1-demo`, folder: true },
    ],
    [
      'single-step group',
      { kind: 'group', phase: 'inception', measure: 'reviews' },
      { value: 1, path: `${R}/inception/requirements-analysis`, folder: true },
    ],
    ['findings total', { kind: 'findings', measure: 'total' }, { value: 5, path: R, folder: true }],
    [
      'findings settled',
      { kind: 'findings', measure: 'settled' },
      { value: 2, path: R, folder: true },
    ],
    [
      'findings unsettled',
      { kind: 'findings', measure: 'unsettled' },
      { value: 3, path: R, folder: true },
    ],
    [
      'findings that sent the work back',
      { kind: 'findings', measure: 'sentBack' },
      { value: 2, path: R, folder: true },
    ],
    [
      'notes on work that passed',
      { kind: 'findings', measure: 'notes' },
      { value: 1, path: R, folder: true },
    ],
    [
      'loop exits',
      { kind: 'loopExits', exit: 'no-gate' },
      { value: 1, path: `${R}/aidlc-state.md`, folder: false },
    ],
    [
      'agent runs',
      { kind: 'agent', role: 'reviewer', agent: 'aidlc-architecture-reviewer-agent' },
      {
        value: 3,
        path: `${R}/construction/u1-demo/functional-design/reviews/review-01.md`,
        folder: false,
      },
    ],
    [
      'agent runs in one step',
      {
        kind: 'agent',
        role: 'reviewer',
        agent: 'aidlc-architecture-reviewer-agent',
        stepKey: 'construction/u1-demo/code-generation#1',
      },
      {
        value: 1,
        path: `${R}/construction/u1-demo/code-generation/reviews/review-01.md`,
        folder: false,
      },
    ],
    [
      'context, one file',
      { kind: 'context', label: 'state file' },
      { value: 1, path: `${R}/aidlc-state.md`, folder: false },
    ],
    [
      'context, several files',
      { kind: 'context', label: 'step diary' },
      { value: 2, path: R, folder: true },
    ],
    [
      'running total',
      { kind: 'running', stepKey: 'inception/requirements-analysis#1', measure: 'findings' },
      { value: 3, path: R, folder: true },
    ],
  ])('%s', (_name, source, expected) => {
    expect(resolveShownSource(exported, source)).toEqual(expected);
  });

  it('gives a step at attempt 2 with no change its zero counts', () => {
    expect(
      resolveShownSource(exported, {
        kind: 'step',
        stepKey: 'ideation/rough-mockups#2',
        measure: 'decisions',
      })?.value,
    ).toBe(0);
  });
});

describe('resolveShownSource: a source that does not resolve', () => {
  it.each<[string, ShownSource]>([
    ['receipt', { kind: 'receipt', key: 'reviews' }],
    ['step', { kind: 'step', stepKey: 'ideation/nowhere#1', measure: 'decisions' }],
    ['group', { kind: 'group', phase: 'operation', measure: 'steps' }],
    ['unit group', { kind: 'group', phase: 'construction', unit: 'u9-none', measure: 'steps' }],
    ['agent', { kind: 'agent', role: 'developer', agent: 'aidlc-nobody-agent' }],
    [
      'agent in a step',
      {
        kind: 'agent',
        role: 'developer',
        agent: 'aidlc-developer-agent',
        stepKey: 'ideation/intent-capture#1',
      },
    ],
    ['context', { kind: 'context', label: 'rules' }],
    ['running', { kind: 'running', stepKey: 'ideation/nowhere#1', measure: 'decisions' }],
  ])('%s', (name, source) => {
    const changed = structuredClone(exported);
    if (name === 'receipt') {
      changed.receipts = changed.receipts.filter((receipt) => receipt.key !== 'reviews');
    }
    if (name === 'context') {
      changed.context = changed.context.filter((entry) => entry.label !== 'rules');
    }
    expect(resolveShownSource(changed, source)).toBeUndefined();
  });

  it('never throws, even on a broken export', () => {
    const broken = { ...exported, totals: null } as unknown as ReceiptsExport;
    expect(
      resolveShownSource(broken, {
        kind: 'step',
        stepKey: 'ideation/intent-capture#1',
        measure: 'decisions',
      }),
    ).toBeUndefined();
  });

  it('gives no group count when a step has no totals point', () => {
    const changed = structuredClone(exported);
    changed.totals = changed.totals.filter((point) => point.stepKey !== 'ideation/rough-mockups#2');
    expect(
      resolveShownSource(changed, { kind: 'group', phase: 'ideation', measure: 'decisions' }),
    ).toBeUndefined();
  });
});

describe('recordFolder and longestCommonFolder', () => {
  it('is the folder of the stages-done state file', () => {
    expect(recordFolder(exported)).toBe(R);
  });

  it('falls back to the longest common folder of the steps without stages-done', () => {
    const changed = structuredClone(exported);
    changed.receipts = changed.receipts.filter((receipt) => receipt.key !== 'stages-done');
    expect(recordFolder(changed)).toBe(R);
    changed.timeline = changed.timeline.filter((step) => step.phase === 'ideation');
    expect(recordFolder(changed)).toBe(`${R}/ideation`);
  });

  it('links loop exits to the record folder without stages-done', () => {
    const changed = structuredClone(exported);
    changed.receipts = changed.receipts.filter((receipt) => receipt.key !== 'stages-done');
    expect(resolveShownSource(changed, { kind: 'loopExits', exit: 'approved' })).toEqual({
      value: 1,
      path: R,
      folder: true,
    });
  });

  it('finds no common folder for unrelated paths or none', () => {
    expect(longestCommonFolder(['a/b', 'c/d'])).toBeUndefined();
    expect(longestCommonFolder([])).toBeUndefined();
    expect(longestCommonFolder(['a/b/c', 'a/b/d', 'a/b'])).toBe('a/b');
  });
});

describe('sourceKey', () => {
  it.each<[ShownSource, string]>([
    [{ kind: 'receipt', key: 'decisions' }, 'decisions'],
    [{ kind: 'loopTotals', name: 'checks' }, 'loopTotals.checks'],
    [
      { kind: 'step', stepKey: 'inception/requirements-analysis#1', measure: 'decisions' },
      'step:inception/requirements-analysis#1.decisions',
    ],
    [{ kind: 'group', phase: 'ideation', measure: 'steps' }, 'group:ideation.steps'],
    [
      { kind: 'group', phase: 'construction', unit: 'u1-demo', measure: 'reviews' },
      'group:construction/u1-demo.reviews',
    ],
    [{ kind: 'findings', measure: 'unsettled' }, 'findings.unsettled'],
    [{ kind: 'loopExits', exit: 'no-gate' }, 'loopExits.no-gate'],
    [{ kind: 'agent', role: 'lead', agent: 'orchestrator' }, 'agent:lead/orchestrator.runs'],
    [
      { kind: 'agent', role: 'lead', agent: 'orchestrator', stepKey: 'a#1' },
      'agent:lead/orchestrator@a#1.runs',
    ],
    [{ kind: 'context', label: 'step diary' }, 'context:step diary.files'],
    [{ kind: 'running', stepKey: 'a#1', measure: 'settled' }, 'running:a#1.settled'],
  ])('%j gives %s', (source, key) => {
    expect(sourceKey(source)).toBe(key);
  });
});

describe('resolvedHref', () => {
  const commit = 'a'.repeat(40);

  it('links a folder with /tree/ and a file with /blob/', () => {
    expect(resolvedHref(commit, { value: 1, path: 'x/y', folder: true })).toBe(
      `https://github.com/kaipainenoskari/brand/tree/${commit}/x/y`,
    );
    expect(resolvedHref(commit, { value: 1, path: 'x/y.md', folder: false })).toBe(
      `https://github.com/kaipainenoskari/brand/blob/${commit}/x/y.md`,
    );
  });

  it('throws on a bad commit', () => {
    expect(() => resolvedHref('nope', { value: 1, path: 'x', folder: true })).toThrow(/not 40/);
  });
});
