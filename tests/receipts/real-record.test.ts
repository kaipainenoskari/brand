import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { countDoneStages } from '../../scripts/receipts/count.ts';
import type { GitReader } from '../../scripts/receipts/git.ts';
import { buildReceipts, DEFAULT_RECORD_PATH } from '../../scripts/receipts/run.ts';
import { readFacts } from '../../src/lib/receipts/facts/index.ts';
import { readVerdict } from '../../src/lib/receipts/facts/laps.ts';
import { LEAD_AGENT } from '../../src/lib/receipts/facts/agents.ts';
import { loadReceiptsExport } from '../../src/lib/receipts/load.ts';
import type { ReceiptsExport } from '../../src/lib/receipts/schema.ts';

// The committed export and the real record (R-25, R-39; NFR10.7, NFR11.2).
// A stale export never fails this test: only the launch check does (R-24).

const git: GitReader = { head: () => 'f'.repeat(40), isDirty: () => false };
const STATE = `${DEFAULT_RECORD_PATH}/aidlc-state.md`;
const auditPresent = existsSync(`${DEFAULT_RECORD_PATH}/audit`);
if (!auditPresent) {
  console.warn(
    `real-record test: ${DEFAULT_RECORD_PATH}/audit not found; event assertions skipped (R-39)`,
  );
}

/** Leaves out the fields that change on every run. */
function stable(exported: ReceiptsExport) {
  const rest: Partial<ReceiptsExport> = { ...exported };
  delete rest.generatedAt;
  delete rest.commit;
  return rest;
}

/** Compares an export with a fresh recount only when its digest is the record's (R-25). */
function compareWithRecord(
  exported: ReceiptsExport,
  fresh: ReceiptsExport,
): 'stale' | 'equal' | 'different' {
  if (exported.recordsDigest !== fresh.recordsDigest) {
    return 'stale';
  }
  return JSON.stringify(stable(exported)) === JSON.stringify(stable(fresh)) ? 'equal' : 'different';
}

describe('the committed export', () => {
  it('is a valid, consistent v2 export', async () => {
    const exported = await loadReceiptsExport();
    expect(exported.formatVersion).toBe(2);
    expect(exported.countingRuleVersion).toBe(2);
  });

  it('keeps the v1 rule for stages-done: one file, the state file, counted by Stage Progress boxes', async () => {
    const exported = await loadReceiptsExport();
    const receipt = exported.receipts.find((entry) => entry.key === 'stages-done');
    expect(receipt).toMatchObject({ unit: 'stages', sourcePath: STATE });
    const { count, errors } = countDoneStages(readFileSync(STATE, 'utf8'));
    expect(errors).toEqual([]);
    expect(count).toBeGreaterThan(0);
  });

  it.skipIf(!auditPresent)('equals a fresh recount when its digest is fresh', async () => {
    const exported = await loadReceiptsExport();
    const { exported: fresh } = buildReceipts({ git });
    const result = compareWithRecord(exported, fresh);
    if (result === 'stale') {
      console.warn(
        'real-record test: the export is stale; run bun run receipts (not a failure, R-24)',
      );
    }
    expect(result).not.toBe('different');
  });

  it.skipIf(!auditPresent)(
    'passes with an export whose digest differs (stale is not a failure)',
    async () => {
      const other = await loadReceiptsExport('tests/fixtures/data/receipts-valid.json');
      const { exported: fresh } = buildReceipts({ git });
      expect(compareWithRecord(other, fresh)).toBe('stale');
    },
  );
});

describe.skipIf(!auditPresent)('the counting rule over the real record', () => {
  const { exported } = buildReceipts({ git });
  const facts = readFacts();
  const count = (key: string) => exported.receipts.find((entry) => entry.key === key)?.count ?? 0;

  it('is not fatal, and settled is never more than raised', () => {
    expect(exported.timeline.length).toBeGreaterThan(0);
    expect(count('findings-settled')).toBeLessThanOrEqual(count('review-findings'));
    for (const point of exported.totals) {
      expect(point.findingsSettled).toBeLessThanOrEqual(point.findingsRaised);
    }
  });

  it('ends the totals on the counts and has loop totals equal to its laps', () => {
    expect(exported.totals.at(-1)).toMatchObject({
      decisions: count('decisions'),
      findingsRaised: count('review-findings'),
      findingsSettled: count('findings-settled'),
      reviews: count('reviews'),
    });
    expect(exported.loopTotals.checks).toBe(exported.laps.length);
    expect(exported.loopTotals.checks).toBe(count('reviews'));
    expect(exported.loopTotals.loops).toBe(exported.loops.length);
  });

  it("gives every lap its review file's verdict", () => {
    for (const lap of exported.laps) {
      expect(readVerdict(readFileSync(lap.reviewHref, 'utf8'), lap.reviewHref), lap.lapRef).toBe(
        lap.verdict,
      );
    }
  });

  it('finds every agent name in its linked file (FR2.8)', () => {
    for (const agent of exported.agents) {
      if (agent.agent === LEAD_AGENT) {
        expect(agent.recordHref).toBe(STATE);
      } else {
        expect(readFileSync(agent.recordHref, 'utf8'), agent.runRef).toContain(agent.agent);
      }
    }
  });

  it("points every approval at Oskari's event after the step's last reopening jump", () => {
    if (facts.auditMissing) throw new Error('audit folder missing');
    for (const loop of exported.loops) {
      if (loop.approval === null) continue;
      const approval = loop.approval;
      const type = approval.kind === 'plan' ? 'plan-approved' : 'gate-approved';
      const event = exported.events.find(
        (entry) => entry.at === approval.at && entry.type === type && entry.byOskari,
      );
      expect(event, `${loop.stepKey} approval at ${approval.at}`).toBeDefined();
      const jumps =
        facts.steps.find((step) => step.stepKey === loop.stepKey)?.events.reopenJumps ?? [];
      for (const jump of jumps) {
        expect(Date.parse(approval.at), loop.stepKey).toBeGreaterThan(Date.parse(jump));
      }
    }
  });

  it('gives no U2 step a checkpoint approval (its checkpoints were automatic)', () => {
    const u2 = exported.loops.filter((loop) =>
      loop.stepKey.startsWith('construction/u2-brand-data/'),
    );
    expect(u2.length).toBeGreaterThan(0);
    expect(u2.filter((loop) => loop.approval?.kind === 'checkpoint')).toEqual([]);
  });

  it('gives domain-design and refined-mockups gate approvals, and has a gate approval of Oskari', () => {
    for (const key of ['inception/domain-design#1', 'inception/refined-mockups#1']) {
      expect(exported.loops.find((loop) => loop.stepKey === key)?.approval?.kind, key).toBe('gate');
    }
    expect(exported.events.some((event) => event.type === 'gate-approved' && event.byOskari)).toBe(
      true,
    );
  });

  it('has no plain email in the export, and events carry only their six fields (NFR6.5)', () => {
    expect(JSON.stringify(exported)).not.toMatch(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
    for (const event of exported.events) {
      expect(Object.keys(event).sort()).toEqual([
        'at',
        'byOskari',
        'stage',
        'stages',
        'type',
        'unit',
      ]);
    }
  });
});
