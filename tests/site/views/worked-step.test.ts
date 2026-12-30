import { describe, expect, it } from 'vitest';
import { collected } from '../../../src/lib/site/shown.ts';
import type { SiteData } from '../../../src/lib/site/types.ts';
import { workedStepView } from '../../../src/lib/site/views/worked-step.ts';
import type { Guide } from '../../../src/lib/writing/types.ts';
import { fixtureSite } from '../fixture.ts';

const C = 'fedcba9876543210fedcba9876543210fedcba98';
const PAGE = '/guides/loop-guide';

function loopGuide(data: SiteData): Guide {
  return data.writing.guides.find((guide) => guide.workAnchor === '#loop')!;
}

describe('workedStepView', () => {
  it('builds the block for a step approved at a gate', async () => {
    const data = await fixtureSite();
    const view = workedStepView(data, loopGuide(data), PAGE)!;
    expect(view.stepName).toBe('Intent Capture');
    expect(view.recordHref).toBe(
      `https://github.com/kaipainenoskari/brand/tree/${C}/tests/fixtures/record/ideation/intent-capture`,
    );
    expect(view.approval).toEqual({
      kind: 'approved',
      approvalKind: 'gate',
      text: 'approved by a human (gate)',
      href: `https://github.com/kaipainenoskari/brand/blob/${C}/tests/fixtures/record/aidlc-state.md`,
    });
    expect(view.showOutcomeNote).toBe(true);
    expect(view.row?.stepKey).toBe('ideation/intent-capture#1');
    expect(view.running).toHaveLength(6);
  });

  it('gives every count from its step source, on the guide page', async () => {
    const data = await fixtureSite();
    const view = workedStepView(data, loopGuide(data), PAGE)!;
    const counts = view.counts;
    expect(
      [counts.decisions, counts.reviews, counts.findings, counts.settled].map((n) => [
        n?.key,
        n?.value,
      ]),
    ).toEqual([
      ['step:ideation/intent-capture#1.decisions', 2],
      ['step:ideation/intent-capture#1.reviews', 1],
      ['step:ideation/intent-capture#1.findings', 2],
      ['step:ideation/intent-capture#1.settled', 1],
    ]);
    expect(collected().numbers.every((number) => number.page === PAGE)).toBe(true);
    expect(collected().unresolved).toEqual([]);
  });

  it('counts the steps that moved on with no gate for the honest line', async () => {
    const data = await fixtureSite();
    const view = workedStepView(data, loopGuide(data), PAGE)!;
    expect(view.honestCount).toMatchObject({ key: 'loopExits.no-gate', value: 1 });
  });

  it('names an approved plan with its kind', async () => {
    const data = await fixtureSite();
    const exported = structuredClone(data.exported);
    exported.loops = exported.loops.map((loop) =>
      loop.stepKey === 'ideation/intent-capture#1'
        ? {
            ...loop,
            approval: {
              kind: 'plan',
              at: '2026-12-14T09:15:00Z',
              href: 'tests/fixtures/record/aidlc-state.md',
            },
          }
        : loop,
    );
    const changed = {
      ...data,
      exported,
      index: { ...data.index, loopByStep: new Map(exported.loops.map((l) => [l.stepKey, l])) },
    };
    expect(workedStepView(changed, loopGuide(data), PAGE)?.approval.text).toBe(
      'approved by a human (plan)',
    );
  });

  it('gives null for a guide with no worked step, and throws for a step not in the export', async () => {
    const data = await fixtureSite();
    const guide = loopGuide(data);
    const withoutStep: Guide = { ...guide };
    delete withoutStep.workedStep;
    expect(workedStepView(data, withoutStep, PAGE)).toBeNull();
    expect(() => workedStepView(data, { ...guide, workedStep: 'gone#1' }, PAGE)).toThrow(
      /not in the export/,
    );
  });
});
