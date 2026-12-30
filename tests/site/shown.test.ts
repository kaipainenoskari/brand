import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { ShownSource } from '../../src/lib/receipts/shown.ts';
import { assembleSiteData } from '../../src/lib/site/assemble.ts';
import {
  beginPage,
  collected,
  resetCollector,
  setProofContext,
  shown,
} from '../../src/lib/site/shown.ts';
import type { SiteData } from '../../src/lib/site/types.ts';
import { FIXTURE_COMMIT, fixtureInput } from './fixture.ts';

const R = 'tests/fixtures/record';
const BLOB = `https://github.com/kaipainenoskari/brand/blob/${FIXTURE_COMMIT}`;
const TREE = `https://github.com/kaipainenoskari/brand/tree/${FIXTURE_COMMIT}`;
let data: SiteData;

beforeAll(async () => {
  data = assembleSiteData(await fixtureInput()).data;
});

beforeEach(() => {
  resetCollector();
  setProofContext({ exported: data.exported, commit: data.commit, claims: data.brand.data.claims });
});

describe('shown', () => {
  it.each<[ShownSource, string, number, string]>([
    [{ kind: 'receipt', key: 'stages-done' }, 'stages-done', 4, `${BLOB}/${R}/aidlc-state.md`],
    [{ kind: 'receipt', key: 'decisions' }, 'decisions', 6, `${TREE}/${R}`],
    [
      { kind: 'loopTotals', name: 'approvedByOskari' },
      'loopTotals.approvedByOskari',
      2,
      `${TREE}/${R}`,
    ],
    [
      { kind: 'step', stepKey: 'ideation/intent-capture#1', measure: 'decisions' },
      'step:ideation/intent-capture#1.decisions',
      2,
      `${TREE}/${R}/ideation/intent-capture`,
    ],
    [
      { kind: 'group', phase: 'ideation', measure: 'steps' },
      'group:ideation.steps',
      3,
      `${TREE}/${R}/ideation`,
    ],
    [{ kind: 'findings', measure: 'unsettled' }, 'findings.unsettled', 3, `${TREE}/${R}`],
    [{ kind: 'loopExits', exit: 'no-gate' }, 'loopExits.no-gate', 1, `${BLOB}/${R}/aidlc-state.md`],
    [
      { kind: 'agent', role: 'lead', agent: 'orchestrator' },
      'agent:lead/orchestrator.runs',
      6,
      `${BLOB}/${R}/aidlc-state.md`,
    ],
    [
      { kind: 'context', label: 'rules' },
      'context:rules.files',
      1,
      `${BLOB}/tests/fixtures/memory/team.md`,
    ],
    [
      { kind: 'running', stepKey: 'ideation/intent-capture#1', measure: 'settled' },
      'running:ideation/intent-capture#1.settled',
      1,
      `${TREE}/${R}`,
    ],
  ])('%j gives key %s, value %d', (source, key, value, href) => {
    const number = shown('/work', source, 'a label');
    expect(number).toEqual({ page: '/work', key, value, href, source, label: 'a label' });
    expect(collected().numbers).toEqual([number]);
    expect(collected().unresolved).toEqual([]);
  });

  // u6 BR3.5: the two additive source kinds.
  it.each<[ShownSource, string, number, string]>([
    [
      { kind: 'lap', lapRef: 'construction/u1-demo/functional-design#1/lap-1' },
      'lap:construction/u1-demo/functional-design#1/lap-1.findings',
      1,
      `${BLOB}/${R}/construction/u1-demo/functional-design/reviews/review-01.md`,
    ],
    [
      { kind: 'loopLaps', stepKey: 'construction/u1-demo/functional-design#1' },
      'loop:construction/u1-demo/functional-design#1.laps',
      2,
      `${TREE}/${R}/construction/u1-demo/functional-design`,
    ],
    [
      { kind: 'lap', lapRef: 'ideation/rough-mockups#1/lap-1' },
      'lap:ideation/rough-mockups#1/lap-1.findings',
      0,
      `${BLOB}/${R}/ideation/rough-mockups/reviews/review-01.md`,
    ],
  ])('u6: %j gives key %s, value %d', (source, key, value, href) => {
    const number = shown('/', source, 'findings');
    expect(number).toEqual({ page: '/', key, value, href, source, label: 'findings' });
    expect(collected().unresolved).toEqual([]);
  });

  it.each<[ShownSource, string]>([
    [{ kind: 'lap', lapRef: 'gone#1/lap-1' }, 'lap:gone#1/lap-1.findings'],
    [{ kind: 'loopLaps', stepKey: 'gone#1' }, 'loop:gone#1.laps'],
    // In the timeline, but with no loop.
    [
      { kind: 'loopLaps', stepKey: 'ideation/rough-mockups#2' },
      'loop:ideation/rough-mockups#2.laps',
    ],
  ])('u6: %j is unresolved with key %s', (source, key) => {
    expect(shown('/', source, 'passes')).toBeUndefined();
    expect(collected().numbers).toEqual([]);
    expect(collected().unresolved.map((entry) => entry.key)).toEqual([key]);
  });

  it('records an unresolved source and draws nothing', () => {
    const source: ShownSource = { kind: 'step', stepKey: 'gone#1', measure: 'decisions' };
    expect(shown('/work', source, 'Decisions')).toBeUndefined();
    expect(collected().numbers).toEqual([]);
    expect(collected().unresolved).toEqual([
      {
        page: '/work',
        key: 'step:gone#1.decisions',
        label: 'Decisions',
        source,
        reason: 'not in the export',
      },
    ]);
  });

  it('gives undefined and one unresolved entry with no proof context', () => {
    resetCollector();
    expect(shown('/', { kind: 'receipt', key: 'reviews' }, 'Reviews')).toBeUndefined();
    expect(collected().unresolved).toHaveLength(1);
    expect(collected().unresolved[0]?.reason).toBe('no proof context was set');
  });

  it('records a link that cannot be built as unresolved', () => {
    setProofContext({ exported: data.exported, commit: 'not-a-commit', claims: [] });
    expect(shown('/', { kind: 'receipt', key: 'reviews' }, 'Reviews')).toBeUndefined();
    expect(collected().unresolved[0]?.reason).toMatch(/not 40 lowercase hex/);
  });

  it('shares one collector across two cache-busted imports', async () => {
    type Module = typeof import('../../src/lib/site/shown.ts');
    const path = '../../src/lib/site/shown.ts';
    const first = (await import(/* @vite-ignore */ `${path}?copy=1`)) as Module;
    const second = (await import(/* @vite-ignore */ `${path}?copy=2`)) as Module;
    expect(first).not.toBe(second);
    first.shown('/a', { kind: 'receipt', key: 'reviews' }, 'Reviews');
    second.shown('/b', { kind: 'receipt', key: 'decisions' }, 'Decisions');
    expect(collected().numbers.map((number) => number.page)).toEqual(['/a', '/b']);
    expect(second.collected()).toBe(first.collected());
  });

  it('clears only the given page on beginPage', () => {
    shown('/a', { kind: 'receipt', key: 'reviews' }, 'Reviews');
    shown('/b', { kind: 'receipt', key: 'reviews' }, 'Reviews');
    shown('/a', { kind: 'step', stepKey: 'gone#1', measure: 'decisions' }, 'Gone');
    shown('/b', { kind: 'step', stepKey: 'gone#1', measure: 'decisions' }, 'Gone');
    beginPage('/a');
    expect(collected().numbers.map((number) => number.page)).toEqual(['/b']);
    expect(collected().unresolved.map((entry) => entry.page)).toEqual(['/b']);
  });
});
