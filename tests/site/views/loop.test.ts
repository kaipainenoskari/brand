import { describe, expect, it } from 'vitest';
import type { TimelineStep } from '../../../src/lib/receipts/schema.ts';
import { collected } from '../../../src/lib/site/shown.ts';
import {
  approvalsView,
  approvalView,
  guideBackLink,
  loopRows,
  runningTotals,
} from '../../../src/lib/site/views/loop.ts';
import { fixtureSite } from '../fixture.ts';

const C = 'fedcba9876543210fedcba9876543210fedcba98';
const step = (waiting: boolean) => ({ waiting }) as Pick<TimelineStep, 'waiting'>;

describe('loopRows', () => {
  it('gives one row per step in timeline order, with each step’s own counts', async () => {
    const rows = loopRows(await fixtureSite());
    expect(
      rows.map((row) => [
        row.stepName,
        row.decisions?.value,
        row.reviews?.value,
        row.findings?.value,
        row.settled?.value,
      ]),
    ).toEqual([
      ['Intent Capture', 2, 1, 2, 1],
      ['Rough Mockups', 1, 1, 0, 0],
      ['Rough Mockups (attempt 2)', 0, 0, 0, 0],
      ['Requirements Analysis', 1, 1, 1, 0],
      ['Functional Design', 1, 2, 1, 1],
      ['Code Generation', 1, 1, 1, 0],
    ]);
    expect(rows[3]?.decisions?.key).toBe('step:inception/requirements-analysis#1.decisions');
  });

  it('gives each step its BR4.5 approval wording', async () => {
    const rows = loopRows(await fixtureSite());
    expect(rows.map((row) => row.approval.text)).toEqual([
      'approved by a human (gate)',
      'approval not in record',
      'approval not in record',
      'waiting for human review',
      'approval not in record',
      'fixed, not checked again',
    ]);
  });
});

describe('approvalView', () => {
  it('links the approval file at the build commit', () => {
    expect(
      approvalView(
        step(false),
        {
          stepKey: 'a#1',
          exit: 'approved',
          approval: { kind: 'checkpoint', at: '2026-12-14T00:00:00Z', href: 'x/y.md' },
        },
        C,
        false,
      ),
    ).toEqual({
      kind: 'approved',
      approvalKind: 'checkpoint',
      text: 'approved by a human (checkpoint)',
      href: `https://github.com/kaipainenoskari/brand/blob/${C}/x/y.md`,
    });
  });

  it('names no approval when the fix was not checked again', () => {
    const view = approvalView(
      step(false),
      {
        stepKey: 'a#1',
        exit: 'not-checked-again',
        approval: { kind: 'plan', at: '2026-12-14T00:00:00Z', href: 'x/y.md' },
      },
      C,
      true,
    );
    expect(view).toEqual({ kind: 'not-checked-again', text: 'fixed, not checked again' });
  });

  it('names the approval of a result whose last check found problems', () => {
    const approval = { kind: 'gate' as const, at: '2026-12-14T00:00:00Z', href: 'x/y.md' };
    const loop = { stepKey: 'a#1', exit: 'not-checked-again' as const, approval };
    expect(approvalView(step(false), loop, C, true)).toMatchObject({
      kind: 'approved',
      text: 'fixed, not checked again · approved by a human (gate)',
    });
  });

  it('does not say fixed when the record holds no fix', () => {
    const loop = { stepKey: 'a#1', exit: 'not-checked-again' as const, approval: null };
    expect(approvalView(step(false), loop, C, false).text).toBe('last check found problems');
    const approval = { kind: 'gate' as const, at: '2026-12-14T00:00:00Z', href: 'x/y.md' };
    expect(approvalView(step(false), { ...loop, approval }, C, false).text).toBe(
      'last check found problems · approved by a human (gate)',
    );
  });

  it('says waiting for a waiting step with no loop, and not in record otherwise', () => {
    expect(approvalView(step(true), undefined, C, false).kind).toBe('waiting');
    expect(approvalView(step(false), undefined, C, false).kind).toBe('not-in-record');
  });
});

describe('runningTotals', () => {
  it('gives the running totals after each step from running sources', async () => {
    const rows = runningTotals(await fixtureSite());
    expect(
      rows.map((row) => [
        row.decisions?.value,
        row.findings?.value,
        row.settled?.value,
        row.reviews?.value,
      ]),
    ).toEqual([
      [2, 2, 1, 1],
      [3, 2, 1, 2],
      [3, 2, 1, 2],
      [4, 3, 1, 3],
      [5, 4, 2, 5],
      [6, 5, 2, 6],
    ]);
    expect(rows[0]?.decisions?.key).toBe('running:ideation/intent-capture#1.decisions');
  });

  it('skips a totals point for a step not in the timeline', async () => {
    const data = await fixtureSite();
    const exported = structuredClone(data.exported);
    exported.totals.push({
      stepKey: 'gone#1',
      decisions: 6,
      findingsRaised: 5,
      findingsSettled: 2,
      reviews: 6,
    });
    expect(runningTotals({ ...data, exported })).toHaveLength(6);
  });
});

describe('approvalsView and guideBackLink', () => {
  it('gives the approvals line with the honest count', async () => {
    await fixtureSite();
    const view = approvalsView();
    expect(view.line).toBe('Approvals are shown on each step where the record has them.');
    expect(view.honestCount).toMatchObject({ key: 'loopExits.no-gate', value: 1, page: '/record' });
    expect(collected().numbers).toHaveLength(1);
  });

  it('links back to the guide with the anchor, or gives null without one', async () => {
    const data = await fixtureSite();
    expect(guideBackLink(data, '#loop')).toEqual({
      label: 'How this works in general: Loops guide',
      href: '/guides/loop-guide/',
    });
    expect(
      guideBackLink({ ...data, writing: { guides: [], notes: [] } }, '#agent-graph'),
    ).toBeNull();
  });
});
