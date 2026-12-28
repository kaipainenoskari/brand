import { describe, expect, it } from 'vitest';
import {
  fixSource,
  lapCause,
  loopExit,
  loopTotals,
  selectFixLine,
  stepApproval,
  stepEventFacts,
  type LapRef,
  type StepEventFacts,
} from '../../src/lib/receipts/loop.ts';
import type { LoopLap, RecordEvent, StepLoop } from '../../src/lib/receipts/schema.ts';

const STATE = 'r/aidlc-state.md';
const QUESTIONS = 'r/construction/u1/code-generation/code-generation-questions.md';
const hrefs = { stateHref: STATE, questionsHref: QUESTIONS };

function at(minute: number): string {
  return `2026-12-14T10:${String(minute).padStart(2, '0')}:00Z`;
}

function event(
  type: RecordEvent['type'],
  minute: number,
  stage: string,
  extra: Partial<RecordEvent> = {},
): RecordEvent {
  return { type, at: at(minute), stage, unit: null, stages: [stage], byOskari: false, ...extra };
}

const noFacts: StepEventFacts = { changeRequests: [], reopenJumps: [], approvals: [] };
const passed = (lap: number, minute: number | null): LapRef => ({
  lap,
  verdict: 'READY',
  at: minute === null ? null : at(minute),
});
const failed = (lap: number, minute: number | null): LapRef => ({
  lap,
  verdict: 'NOT-READY',
  at: minute === null ? null : at(minute),
});

describe('stepEventFacts', () => {
  const events: RecordEvent[] = [
    event('gate-rejected', 1, 'domain-design'),
    event('gate-approved', 2, 'domain-design', { byOskari: true }),
    event('gate-approved', 3, 'domain-design', { byOskari: false }),
    event('gate-approved', 4, 'code-generation', {
      unit: 'u1',
      stages: ['functional-design', 'code-generation'],
      byOskari: true,
    }),
    event('plan-changes', 5, 'code-generation', { unit: 'u1' }),
    event('plan-approved', 6, 'code-generation', { unit: 'u1', byOskari: true }),
    event('plan-approved', 7, 'code-generation', { unit: 'u2', byOskari: true }),
    event('gate-rejected', 8, 'code-generation'),
  ];

  it('takes a gate approval and a gate rejection for a stage outside Construction', () => {
    const facts = stepEventFacts({ stage: 'domain-design', unit: null }, events, [], hrefs);
    expect(facts.changeRequests).toEqual([at(1)]);
    expect(facts.approvals).toEqual([{ kind: 'gate', at: at(2), href: STATE }]);
  });

  it('takes the checkpoint, the plan approval and the plan change for its Unit only', () => {
    const facts = stepEventFacts({ stage: 'code-generation', unit: 'u1' }, events, [at(0)], hrefs);
    expect(facts.changeRequests).toEqual([at(5)]);
    expect(facts.approvals).toEqual([
      { kind: 'checkpoint', at: at(4), href: STATE },
      { kind: 'plan', at: at(6), href: QUESTIONS },
    ]);
    expect(facts.reopenJumps).toEqual([at(0)]);
  });

  it('gives a plan approval only on the code-generation step, and never a gate rejection in Construction', () => {
    const facts = stepEventFacts({ stage: 'functional-design', unit: 'u1' }, events, [], hrefs);
    expect(facts.changeRequests).toEqual([]);
    expect(facts.approvals.map((approval) => approval.kind)).toEqual(['checkpoint']);
  });

  it('links a plan approval to the state file when the step has no questions file', () => {
    const facts = stepEventFacts({ stage: 'code-generation', unit: 'u2' }, events, [], {
      stateHref: STATE,
      questionsHref: null,
    });
    expect(facts.approvals).toEqual([{ kind: 'plan', at: at(7), href: STATE }]);
  });

  it('never takes an automatic checkpoint (byOskari false) as an approval', () => {
    const automatic = [
      event('gate-approved', 9, 'code-generation', { unit: 'u2', byOskari: false }),
    ];
    const facts = stepEventFacts({ stage: 'code-generation', unit: 'u2' }, automatic, [], hrefs);
    expect(facts.approvals).toEqual([]);
    expect(stepApproval(facts)).toBeNull();
  });
});

describe('stepApproval (R-31b)', () => {
  const gate = (minute: number) => ({ kind: 'gate' as const, at: at(minute), href: STATE });

  it('takes the latest approval', () => {
    expect(stepApproval({ ...noFacts, approvals: [gate(5), gate(9), gate(7)] })).toEqual(gate(9));
  });

  it('drops an approval from before the last reopening jump', () => {
    expect(stepApproval({ ...noFacts, reopenJumps: [at(6)], approvals: [gate(5)] })).toBeNull();
    expect(
      stepApproval({ ...noFacts, reopenJumps: [at(2), at(6)], approvals: [gate(5), gate(8)] }),
    ).toEqual(gate(8));
  });

  it('is null with no approval', () => {
    expect(stepApproval(noFacts)).toBeNull();
  });
});

describe('lapCause (R-30a)', () => {
  it('is first for lap 1', () => {
    expect(lapCause(null, passed(1, 5), noFacts)).toBe('first');
  });

  it('is fix after a failed lap', () => {
    expect(lapCause(failed(1, 1), passed(2, 9), noFacts)).toBe('fix');
  });

  it('is oskari-changes when his change request falls between the laps, even after a failed lap', () => {
    const facts = { ...noFacts, changeRequests: [at(5)] };
    expect(lapCause(failed(1, 1), passed(2, 9), facts)).toBe('oskari-changes');
    expect(lapCause(passed(1, 1), passed(2, 9), facts)).toBe('oskari-changes');
  });

  it('is revisited when a reopening jump falls between two passed laps', () => {
    expect(lapCause(passed(1, 1), passed(2, 9), { ...noFacts, reopenJumps: [at(5)] })).toBe(
      'revisited',
    );
  });

  it('is fix, not revisited, after a failed lap with a jump between', () => {
    expect(lapCause(failed(1, 1), passed(2, 9), { ...noFacts, reopenJumps: [at(5)] })).toBe('fix');
  });

  it('ignores events outside the two laps, and events at their exact times', () => {
    const facts = { ...noFacts, changeRequests: [at(0), at(1), at(9)], reopenJumps: [at(10)] };
    expect(lapCause(passed(1, 1), passed(2, 9), facts)).toBe('reworked');
  });

  it('with a null time claims no Oskari cause and no revisit', () => {
    const facts = { ...noFacts, changeRequests: [at(5)], reopenJumps: [at(5)] };
    expect(lapCause(passed(1, null), passed(2, 9), facts)).toBe('reworked');
    expect(lapCause(failed(1, 1), passed(2, null), facts)).toBe('fix');
  });
});

describe('loopExit (R-31c)', () => {
  const approval = { kind: 'gate' as const, at: at(9), href: STATE };
  const plain = { waiting: false, reopened: false };

  it('is waiting first, whatever else holds', () => {
    expect(loopExit({ waiting: true, reopened: true }, [failed(1, 1)], approval)).toBe('waiting');
  });

  it('is not-checked-again when the last lap failed, even with a later approval', () => {
    expect(loopExit(plain, [passed(1, 1), failed(2, 2)], approval)).toBe('not-checked-again');
  });

  it('is approved when there is an approval', () => {
    expect(loopExit({ waiting: false, reopened: true }, [passed(1, 1)], approval)).toBe('approved');
  });

  it('is reopened with no approval after the jump', () => {
    expect(loopExit({ waiting: false, reopened: true }, [passed(1, 1)], null)).toBe('reopened');
  });

  it('is no-gate for a done step with no approval of Oskari', () => {
    expect(loopExit(plain, [passed(1, 1)], null)).toBe('no-gate');
  });
});

describe('fixSource and selectFixLine (R-32a)', () => {
  const diary = 'r/inception/x/memory.md';

  it('is the next review file for a failed lap that has one', () => {
    expect(fixSource(failed(1, 1), 'r/x/reviews/review-02.md', { href: diary })).toEqual({
      kind: 'review',
      href: 'r/x/reviews/review-02.md',
    });
  });

  it('is the diary line for a failed last lap, else not recorded', () => {
    expect(fixSource(failed(2, 1), null, { href: diary })).toEqual({ kind: 'diary', href: diary });
    expect(fixSource(failed(2, 1), null, null)).toBeNull();
  });

  it('is null for a passed lap', () => {
    expect(fixSource(passed(1, 1), 'r/x/reviews/review-02.md', { href: diary })).toBeNull();
  });

  it('takes the earliest matching line at or after the lap, whatever the file order', () => {
    const lines = [
      { at: at(30), href: diary, id: 'newest' },
      { at: at(20), href: diary, id: 'earliest after' },
      { at: at(5), href: diary, id: 'before the lap' },
    ];
    expect(selectFixLine(lines, at(10))?.id).toBe('earliest after');
    expect(selectFixLine(lines, at(20))?.id).toBe('earliest after');
  });

  it('takes no line before the lap, and none for a null lap time', () => {
    const lines = [{ at: at(5), href: diary }];
    expect(selectFixLine(lines, at(10))).toBeNull();
    expect(selectFixLine(lines, null)).toBeNull();
  });
});

describe('loopTotals (R-37a)', () => {
  const approval = { kind: 'gate' as const, at: at(9), href: STATE };
  // A written fixture: three loops, six laps.
  const loops: Pick<StepLoop, 'approval'>[] = [
    { approval },
    { approval: null },
    { approval: { ...approval, kind: 'plan' } },
  ];
  const lap = (
    stepKey: string,
    n: number,
    verdict: LoopLap['verdict'],
    findings: number,
    fix: LoopLap['fixSource'] = null,
  ) => ({ stepKey, lap: n, verdict, findings, fixSource: fix });
  const laps = [
    lap('a', 1, 'NOT-READY', 3, { kind: 'review', href: 'r/a/reviews/review-02.md' }),
    lap('a', 2, 'READY', 1),
    lap('b', 1, 'READY', 0),
    lap('b', 2, 'NOT-READY', 2, { kind: 'diary', href: 'r/b/memory.md' }),
    lap('c', 1, 'NOT-READY', 4),
    lap('c', 2, 'READY', 0),
  ];

  it('gives the numbers written here, a plan approval not being an approved result', () => {
    expect(loopTotals(loops, laps)).toEqual({
      loops: 3,
      checks: 6,
      checksFailed: 3,
      fixedCheckedAgain: 7,
      fixedNotCheckedAgain: 2,
      approvedByOskari: 2,
      resultsApproved: 1,
    });
  });

  it('counts a failed last lap with no recorded fix in neither fixed number', () => {
    expect(loopTotals([{ approval: null }], [lap('d', 1, 'NOT-READY', 5)])).toEqual({
      loops: 1,
      checks: 1,
      checksFailed: 1,
      fixedCheckedAgain: 0,
      fixedNotCheckedAgain: 0,
      approvedByOskari: 0,
      resultsApproved: 0,
    });
  });

  it('is all zeros for no loops', () => {
    expect(Object.values(loopTotals([], [])).every((value) => value === 0)).toBe(true);
  });
});
