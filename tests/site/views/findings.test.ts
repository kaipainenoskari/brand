import { describe, expect, it } from 'vitest';
import { findingGroups, findingTotals } from '../../../src/lib/site/views/findings.ts';
import { timelineStepView } from '../../../src/lib/site/views/timeline.ts';
import type { SiteData } from '../../../src/lib/site/types.ts';
import { fixtureSite } from '../fixture.ts';

const BLOB =
  'https://github.com/kaipainenoskari/brand/blob/fedcba9876543210fedcba9876543210fedcba98';

const rowsOf = (data: SiteData) => findingGroups(data).flatMap((group) => group.rows);

describe('findingGroups', () => {
  it('lists findings in timeline order with the first sentence, outcome, severity and review link', async () => {
    const rows = rowsOf(await fixtureSite());
    expect(
      rows.map((row) => [row.findingId, row.stepName, row.outcome, row.severity, row.sentence]),
    ).toEqual([
      [
        'R-01',
        'Intent Capture',
        'settled',
        'Major',
        'The section says "None", but the answer only settled one thing.',
      ],
      ['R-02', 'Intent Capture', 'raised', null, 'no full stop here'],
      ['F-1', 'Requirements Analysis', 'raised', 'Minor', 'Plain sentence one.'],
      ['R-01', 'Functional Design', 'settled', 'Major', 'Fixed thing!'],
      ['R-01', 'Code Generation', 'raised', 'Low', 'Is this right?'],
    ]);
    expect(rows[0]?.href).toBe(
      `${BLOB}/tests/fixtures/record/ideation/intent-capture/reviews/review-01.md`,
    );
  });

  it('gives each step with findings one titled group that the timeline can link to', async () => {
    const data = await fixtureSite();
    const groups = findingGroups(data);
    expect(groups.map((group) => group.title)).toEqual([
      'Intent Capture',
      'Requirements Analysis',
      'Demo piece: Functional Design',
      'Demo piece: Code Generation',
    ]);
    const ids = groups.map((group) => group.id);
    expect(new Set(ids).size).toBe(ids.length);
    const linked = data.exported.timeline.map((step) => timelineStepView(data, step).findingsId);
    expect(linked.filter((id) => id !== null)).toEqual(ids);
  });

  it('follows the timeline, not the export finding order', async () => {
    const data = await fixtureSite();
    const reversed = {
      ...data,
      exported: { ...data.exported, findings: [...data.exported.findings].reverse() },
    };
    expect(rowsOf(reversed).map((row) => row.findingRef)).toEqual(
      rowsOf(data).map((row) => row.findingRef),
    );
  });
});

describe('findingTotals', () => {
  it('says what happened to every finding, from findings sources', async () => {
    await fixtureSite();
    const totals = findingTotals();
    const parts = [totals.settled, totals.sentBack, totals.notes];
    expect(parts.map((part) => part?.value)).toEqual([2, 2, 1]);
    expect(parts.reduce((sum, part) => sum + (part?.value ?? 0), 0)).toBe(totals.total?.value);
    expect(totals.notes?.key).toBe('findings.notes');
  });
});
