import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadBrandData } from '../../src/lib/brand/load.ts';
import { loadReceiptsExport } from '../../src/lib/receipts/load.ts';
import { assembleSiteData } from '../../src/lib/site/assemble.ts';
import { beginPage, collected, resetCollector, setProofContext } from '../../src/lib/site/shown.ts';
import { loadStepLines } from '../../src/lib/site/step-lines.ts';
import type { SiteData } from '../../src/lib/site/types.ts';
import { loopsNumbers, loopsView } from '../../src/lib/site/views/diagrams.ts';
import { stepApproval } from '../../src/lib/site/views/loop.ts';
import { threadSteps, threadTimeline } from '../../src/lib/site/views/thread.ts';
import { loadWriting } from '../../src/lib/writing/load.ts';

// u6 NFR13.6, NFR13.7, BR3.2, R-01 and 2-R-03, NFR1.9, over the real `src/data/` and `src/content/`.

let data: SiteData;

beforeAll(async () => {
  const [brand, writing, exported, stepLines] = await Promise.all([
    loadBrandData(),
    loadWriting(process.cwd()),
    loadReceiptsExport(),
    loadStepLines(),
  ]);
  ({ data } = assembleSiteData({
    brand,
    writing,
    exported,
    stepLines,
    currentDigest: null,
    commit: exported.commit,
  }));
});

function fresh(): void {
  resetCollector();
  setProofContext({ exported: data.exported, commit: data.commit, claims: data.brand.data.claims });
}

describe('the loops over the real export', () => {
  it('shows as many approved results as the record has, and as many gold marks', () => {
    fresh();
    const view = loopsView(data, '/');
    const approved = view?.numbers.find((item) => item.name === 'approved')?.number.value;
    const recorded = data.exported.loops.filter(
      (loop) => loop.approval !== null && loop.approval.kind !== 'plan',
    ).length;
    const gold = threadSteps(data).filter((step) => step.approved).length;
    expect(approved).toBe(recorded);
    expect(gold).toBe(recorded);
  });

  it('records exactly the numbers it draws on /work', () => {
    const page = '/work';
    fresh();
    beginPage(page);
    const view = loopsView(data, page);
    if (view === undefined) throw new Error('the real export has no loops');
    const drawn = loopsNumbers(view).map((number) => `${number.key}=${number.value}`);
    const recorded = collected()
      .numbers.filter((number) => number.page === page)
      .map((number) => `${number.key}=${number.value}`);
    expect(recorded.sort()).toEqual(drawn.sort());
    expect(collected().unresolved).toEqual([]);
  });

  it('keeps an unresolved entry off the resolved list', () => {
    fresh();
    const context = collected().context;
    if (context === null) throw new Error('no proof context');
    context.exported = { ...context.exported, laps: context.exported.laps.slice(1) };
    const view = loopsView(data, '/');
    const unresolved = collected().unresolved.map((entry) => entry.key);
    expect(unresolved).toHaveLength(1);
    const resolved = collected().numbers.map((number) => number.key);
    expect(resolved.some((key) => unresolved.includes(key))).toBe(false);
    expect(
      loopsNumbers(view!)
        .map((number) => number.key)
        .sort(),
    ).toEqual(resolved.sort());
  });
});

describe('the thread over the real export', () => {
  it('lists every approved result it counts, with a link', () => {
    const listed = threadTimeline(data)
      .map((step) => stepApproval(data, step))
      .filter((view) => view.kind === 'approved' && view.approvalKind !== 'plan');
    expect(listed).toHaveLength(data.exported.loopTotals.resultsApproved);
  });

  it('never says an approval is missing when the record has one for that step', () => {
    const market = data.exported.timeline.find((step) => step.stage === 'market-research');
    expect(market && stepApproval(data, market)).toMatchObject({
      kind: 'approved',
      text: 'approved by a human (gate)',
    });
  });

  it('marks gold only where the approval came after the last check of that step', () => {
    threadTimeline(data).forEach((step, at) => {
      if (threadSteps(data)[at]?.approved !== true) return;
      const approval = data.index.loopByStep.get(step.stepKey)?.approval;
      const last = (data.index.lapsByStep.get(step.stepKey) ?? [])
        .map((lap) => lap.at)
        .sort()
        .at(-1);
      expect(approval?.kind, step.stepKey).not.toBe('plan');
      expect(Date.parse(approval?.at ?? ''), step.stepKey).toBeGreaterThan(Date.parse(last ?? ''));
    });
  });

  it('draws exactly the loops, checks and approvals the record counts', () => {
    const steps = threadSteps(data);
    expect(steps).toHaveLength(data.exported.loopTotals.loops);
    expect(steps.flatMap((step) => step.checks)).toHaveLength(data.exported.loopTotals.checks);
    expect(steps.filter((step) => step.approved)).toHaveLength(
      data.exported.loopTotals.resultsApproved,
    );
    const problems = steps.flatMap((step) => step.checks).filter((check) => !check.passed);
    expect(problems).toHaveLength(data.exported.loopTotals.checksFailed);
  });
});

describe('the home page source (R-01)', () => {
  it('draws the hero through its slot alone', () => {
    const source = readFileSync('src/pages/index.astro', 'utf8');
    expect(source).not.toContain('loopRows');
    expect(source).not.toContain('heroData');
    expect(source).not.toContain('slotComponent');
    expect(source).toContain('<DiagramSlot name="home-hero"');
  });
});
