import { beforeEach, describe, expect, it } from 'vitest';
import type { ReceiptsExport } from '../../../src/lib/receipts/schema.ts';
import { OUTCOMES, SCENE_WORDS } from '../../../src/lib/site/copy.ts';
import type { SiteData } from '../../../src/lib/site/types.ts';
import { outcomeOf, scenePayload, sceneSteps } from '../../../src/lib/site/views/scene.ts';
import { threadSteps, threadTimeline } from '../../../src/lib/site/views/thread.ts';
import { fixtureSite } from '../fixture.ts';

// Work scene design, "Honesty rules".

const DESIGN = 'construction/u1-demo/functional-design#1';
let data: SiteData;

beforeEach(async () => {
  data = await fixtureSite();
});

const changed = (change: (exported: ReceiptsExport) => void) =>
  fixtureSite((input) => {
    const exported = structuredClone(input.exported);
    change(exported);
    return { ...input, exported };
  });
const indexOf = (site: SiteData, key: string) =>
  threadTimeline(site).findIndex((step) => step.stepKey === key);

describe('sceneSteps', () => {
  it('has the thread’s own steps and checks, in the same order', () => {
    const steps = sceneSteps(data);
    expect(steps.map((step) => [step.part, step.name, step.approved, step.checks.length])).toEqual(
      threadSteps(data).map((step) => [step.part, step.name, step.approved, step.checks.length]),
    );
    expect(steps.every((step) => step.outcome !== '')).toBe(true);
  });

  it('names a reviewer it has no ball for, and lights none', async () => {
    const other = await changed((exported) => {
      for (const lap of exported.laps) lap.reviewer = 'aidlc-compliance-agent';
    });
    for (const check of sceneSteps(other).flatMap((step) => step.checks)) {
      expect(check.by).toBeNull();
      expect(check.who).not.toBe('');
      expect(Object.values(SCENE_WORDS.knots)).not.toContain(check.who);
    }
  });

  it('lights a writer only when the record names one', () => {
    const writer = (...agents: ReceiptsExport['agents']) =>
      sceneSteps({ ...data, exported: { ...data.exported, agents } })[indexOf(data, DESIGN)]
        ?.writer;
    const lead = {
      ...data.exported.agents[0]!,
      stepKey: DESIGN,
      agent: 'orchestrator',
      kind: 'stage-lead' as const,
    };
    expect(writer()).toBeNull();
    expect(writer({ ...lead, stepKey: 'another#1' })).toBeNull();
    expect(writer(lead)).toBe('orchestrator');
    expect(writer(lead, { ...lead, kind: 'code-build' })).toBe('developer');
  });

  it('quotes the worst finding of a check that failed, and only a whole sentence', async () => {
    const quoted = async (text: string) => {
      const site = await changed((exported) => {
        const lap = exported.laps.find((one) => one.stepKey === DESIGN && one.lap === 1)!;
        lap.verdict = 'NOT-READY';
        const [first] = exported.findings;
        exported.findings = [
          {
            ...first!,
            reviewPath: lap.reviewHref,
            severity: 'Odd',
            text: 'A finding of no known weight here.',
          },
          { ...first!, reviewPath: lap.reviewHref, severity: 'Critical', text },
        ];
      });
      return sceneSteps(site)[indexOf(site, DESIGN)]?.checks[0]?.quote;
    };
    expect(await quoted('The count is wrong on the real files. More.')).toBe(
      'The count is wrong on the real files.',
    );
    expect(await quoted('Too short.')).toBe('');
    expect(await quoted(`Long ${'word '.repeat(60)}end.`)).toBe('');
    expect(await quoted('This one never comes to an end')).toBe('');
  });

  it('quotes nothing from a check that passed', () => {
    for (const check of sceneSteps(data).flatMap((step) => step.checks)) {
      if (check.passed) expect(check.quote).toBe('');
    }
  });
});

describe('outcomeOf', () => {
  const step = () => threadTimeline(data)[indexOf(data, DESIGN)]!;
  const APPROVAL = { kind: 'gate' };
  const outcome = (loop: Record<string, unknown> | undefined, phase = 'construction') => {
    const loops = new Map(data.index.loopByStep);
    if (loop === undefined) loops.delete(DESIGN);
    else loops.set(DESIGN, { ...loops.get(DESIGN)!, approval: null, ...loop } as never);
    const site = { ...data, index: { ...data.index, loopByStep: loops } };
    return outcomeOf(site, { ...step(), phase } as never);
  };

  it.each([
    ['approved', { exit: 'approved', approval: APPROVAL }, OUTCOMES.approved],
    ['plan only', { exit: 'approved', approval: { kind: 'plan' } }, OUTCOMES.planOnly],
    ['no gate', { exit: 'no-gate' }, OUTCOMES.movedOnAsSet],
    ['waiting', { exit: 'waiting' }, OUTCOMES.waiting],
    ['reopened', { exit: 'reopened', approval: APPROVAL }, OUTCOMES.reopened],
    ['no loop at all', undefined, ''],
    [
      'not checked again, then approved',
      { exit: 'not-checked-again', approval: APPROVAL },
      `${OUTCOMES.noFixRecorded} ${OUTCOMES.approved}`,
    ],
  ])('says how it ended: %s', (_name, loop, text) => {
    expect(outcome(loop)).toBe(text);
  });

  it('says a problem was fixed only when the last check has a fix on record', async () => {
    const said = async (first: boolean, last: boolean) => {
      const source = { kind: 'diary' as const, href: 'aidlc/memory.md' };
      const site = await changed((exported) => {
        const laps = exported.laps.filter((lap) => lap.stepKey === DESIGN);
        const latest = Math.max(...laps.map((lap) => lap.lap));
        for (const lap of laps) {
          lap.fixSource = (lap.lap === latest ? last : first) ? source : null;
        }
        const loop = exported.loops.find((one) => one.stepKey === DESIGN)!;
        loop.exit = 'not-checked-again';
        loop.approval = null;
      });
      return outcomeOf(site, threadTimeline(site)[indexOf(site, DESIGN)]!);
    };
    expect(await said(false, true)).toBe(OUTCOMES.notCheckedAgain);
    expect(await said(true, false)).toBe(OUTCOMES.noFixRecorded);
  });

  it('mentions Oskari’s setting only for the steps it was for', () => {
    expect(outcome({ exit: 'no-gate' }, 'inception')).toBe(OUTCOMES.movedOn);
  });
});

describe('scenePayload', () => {
  it('opens Home’s loop, and gives back every review address', () => {
    const payload = scenePayload(data, { step: DESIGN });
    expect(payload.start).toBe(indexOf(data, DESIGN));
    const full = payload.steps.flatMap((step) =>
      step.checks.map((check) => payload.base + check.review),
    );
    expect(full).toEqual(
      threadSteps(data).flatMap((step) => step.checks.map((check) => check.review)),
    );
  });

  it('opens the first loop when Home’s is not there', () => {
    expect(scenePayload(data, { step: 'none' }).start).toBe(0);
  });
});
