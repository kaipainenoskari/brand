import { cpSync, existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GitReader } from '../../scripts/receipts/git.ts';
import { buildReceipts, runReceipts } from '../../scripts/receipts/run.ts';
import { RecordFormatError } from '../../src/lib/receipts/errors.ts';
import { receiptsExportSchema } from '../../src/lib/receipts/schema.ts';

const FAKE_COMMIT = 'f'.repeat(40);
const FIXTURE = 'tests/fixtures/record';
const MEMORY = 'tests/fixtures/memory';

function fakeGit(dirty = false): GitReader {
  return { head: () => FAKE_COMMIT, isDirty: () => dirty };
}

const quiet = { log: () => {}, warn: () => {} };
let dir: string;
let recordPath: string;
let outputPath: string;

beforeEach(async () => {
  await mkdir('tests/.tmp', { recursive: true });
  dir = relative(process.cwd(), await mkdtemp(join('tests/.tmp', 'run-'))).replace(/\\/g, '/');
  recordPath = `${dir}/record`;
  outputPath = `${dir}/receipts.json`;
  cpSync(FIXTURE, recordPath, { recursive: true });
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

function options(extra: Record<string, unknown> = {}) {
  return { recordPath, memoryPath: MEMORY, outputPath, git: fakeGit(), ...quiet, ...extra };
}

describe('buildReceipts over the fixture record (written expected numbers, FR2.6)', () => {
  const { exported, notices } = buildReceipts({
    recordPath: FIXTURE,
    memoryPath: MEMORY,
    git: fakeGit(),
  });

  it('gives the five counts', () => {
    expect(
      exported.receipts.map((receipt) => [
        receipt.key,
        receipt.count,
        receipt.unit,
        receipt.sourcePath,
      ]),
    ).toEqual([
      ['stages-done', 5, 'stages', `${FIXTURE}/aidlc-state.md`],
      ['decisions', 7, 'decisions', FIXTURE],
      ['review-findings', 12, 'findings', FIXTURE],
      ['findings-settled', 5, 'settled', FIXTURE],
      ['reviews', 15, 'reviews', FIXTURE],
    ]);
  });

  it('gives the six loop numbers', () => {
    expect(exported.loopTotals).toEqual({
      loops: 9,
      checks: 15,
      checksFailed: 4,
      fixedCheckedAgain: 5,
      fixedNotCheckedAgain: 1,
      approvedByOskari: 6,
      resultsApproved: 5,
    });
  });

  it('gives the eleven steps in order with their own counts', () => {
    expect(
      exported.timeline.map((step) => [
        step.stepKey,
        step.decisions.length,
        step.findingRefs.length,
      ]),
    ).toEqual([
      ['ideation/intent-capture#1', 4, 4],
      ['ideation/rough-mockups#1', 0, 1],
      ['inception/refined-mockups#1', 0, 2],
      ['inception/domain-design#1', 1, 0],
      ['inception/units-generation#1', 1, 0],
      ['construction/u1-demo/functional-design#1', 0, 1],
      ['construction/u1-demo/nfr-requirements#1', 0, 1],
      ['construction/u1-demo/nfr-design#1', 0, 1],
      ['construction/u1-demo/code-generation#1', 0, 1],
      ['construction/u2-demo/functional-design#1', 0, 1],
      ['construction/u2-demo/code-generation#1', 1, 0],
    ]);
    expect(exported.totals.at(-1)).toEqual({
      stepKey: 'construction/u2-demo/code-generation#1',
      decisions: 7,
      findingsRaised: 12,
      findingsSettled: 5,
      reviews: 15,
    });
  });

  it('gives each loop its exit and approval', () => {
    expect(
      exported.loops.map((loop) => [loop.stepKey, loop.exit, loop.approval?.kind ?? null]),
    ).toEqual([
      ['ideation/intent-capture#1', 'approved', 'gate'],
      ['ideation/rough-mockups#1', 'approved', 'gate'],
      ['inception/refined-mockups#1', 'not-checked-again', 'gate'],
      ['construction/u1-demo/functional-design#1', 'approved', 'checkpoint'],
      ['construction/u1-demo/nfr-requirements#1', 'approved', 'checkpoint'],
      ['construction/u1-demo/nfr-design#1', 'reopened', null],
      ['construction/u1-demo/code-generation#1', 'approved', 'plan'],
      ['construction/u2-demo/functional-design#1', 'waiting', null],
      ['construction/u2-demo/code-generation#1', 'no-gate', null],
    ]);
    expect(exported.loops[6]?.approval).toEqual({
      kind: 'plan',
      at: '2026-12-14T11:05:00Z',
      href: `${FIXTURE}/construction/u1-demo/code-generation/code-generation-questions.md`,
    });
  });

  it('gives each second lap its cause and each failed lap its fix source', () => {
    expect(
      exported.laps.filter((lap) => lap.lap === 2).map((lap) => [lap.stepKey, lap.cause]),
    ).toEqual([
      ['ideation/intent-capture#1', 'fix'],
      ['ideation/rough-mockups#1', 'oskari-changes'],
      ['inception/refined-mockups#1', 'reworked'],
      ['construction/u1-demo/functional-design#1', 'revisited'],
      ['construction/u1-demo/nfr-requirements#1', 'fix'],
      ['construction/u1-demo/code-generation#1', 'oskari-changes'],
    ]);
    expect(
      exported.laps
        .filter((lap) => lap.verdict === 'NOT-READY')
        .map((lap) => [lap.lapRef, lap.findings, lap.fixSource]),
    ).toEqual([
      [
        'ideation/intent-capture#1/lap-1',
        3,
        { kind: 'review', href: `${FIXTURE}/ideation/intent-capture/reviews/review-02.md` },
      ],
      [
        // Two in the table, one of them already solved.
        'inception/refined-mockups#1/lap-2',
        1,
        { kind: 'diary', href: `${FIXTURE}/inception/refined-mockups/memory.md` },
      ],
      [
        'construction/u1-demo/nfr-requirements#1/lap-1',
        1,
        {
          kind: 'review',
          href: `${FIXTURE}/construction/u1-demo/nfr-requirements/reviews/review-10.md`,
        },
      ],
      [
        'construction/u1-demo/code-generation#1/lap-1',
        1,
        {
          kind: 'review',
          href: `${FIXTURE}/construction/u1-demo/code-generation/reviews/review-02.md`,
        },
      ],
    ]);
  });

  it('gives the agents: 11 leads, 15 reviewers and 1 developer', () => {
    const roles = exported.agents.map((agent) => agent.role);
    expect(roles.filter((role) => role === 'lead')).toHaveLength(11);
    expect(roles.filter((role) => role === 'reviewer')).toHaveLength(15);
    expect(
      exported.agents.filter((agent) => agent.role === 'developer').map((agent) => agent.stepKey),
    ).toEqual(['construction/u1-demo/code-generation#1']);
  });

  it('prints the notices: the review with no table, the time mismatch and the stray file', () => {
    expect(notices.map((notice) => notice.reason)).toEqual([
      'review times do not match review files for construction/u1-demo/nfr-requirements#1 (1 events, 2 files)',
      'not a review-N.md file; not read as a review',
      'no New Findings or Findings heading; 0 findings read',
    ]);
  });

  it('copies no audit or diary free text into the export (NFR6.5)', () => {
    const json = JSON.stringify(exported);
    expect(json).not.toContain('MARKER');
    expect(json).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
  });
});

describe('runReceipts', () => {
  it('writes a valid export and prints the counts and loop numbers', async () => {
    const log = vi.fn();
    const result = await runReceipts(
      options({ log, now: () => new Date('2026-12-15T12:00:00.000Z') }),
    );
    const written = receiptsExportSchema.parse(JSON.parse(await readFile(outputPath, 'utf8')));
    expect(written.generatedAt).toBe('2026-12-15T12:00:00.000Z');
    expect(written.recordsDigest).toBe(result.exported.recordsDigest);
    const lines = log.mock.calls.map((call) => String(call[0]));
    expect(lines.slice(0, 8)).toEqual([
      'Stages done: 5',
      'Decisions: 7',
      'Review findings: 12',
      'Findings settled: 5',
      'Reviews: 15',
      'Loops: 9, checks: 15, checks failed: 4, fixed and checked again: 5, fixed, not checked again: 1, approved by Oskari: 6',
      'Steps: 11, laps: 15',
      `Records digest: ${result.exported.recordsDigest}`,
    ]);
    expect(lines[8]).toMatch(/^Wrote .*receipts\.json in \d+\.\d{2}s$/);
    expect(lines.filter((line) => line.startsWith('receipts: notice: '))).toHaveLength(3);
    expect((await readdir(dir)).sort()).toEqual(['receipts.json', 'record']);
  });

  it('writes nothing when a findings table is broken, naming the file and line', async () => {
    await writeFile(outputPath, 'old export');
    const review = `${recordPath}/ideation/rough-mockups/reviews/review-02.md`;
    await writeFile(
      review,
      '**Verdict:** READY\n**Reviewer:** x\n\n## Findings\n\n| ID | Finding |\n|---|---|\n| 1 | a | b |\n',
    );
    await expect(runReceipts(options())).rejects.toThrow(
      new RecordFormatError(review, 8, 'findings row has 3 cells but the header has 2'),
    );
    expect(await readFile(outputPath, 'utf8')).toBe('old export');
    expect((await readdir(dir)).sort()).toEqual(['receipts.json', 'record']);
  });

  it('leaves the review keys out when there are no review files', async () => {
    for (const folder of [
      'ideation/intent-capture',
      'ideation/rough-mockups',
      'inception/refined-mockups',
      'construction/u1-demo/functional-design',
      'construction/u1-demo/nfr-requirements',
      'construction/u1-demo/nfr-design',
      'construction/u1-demo/code-generation',
      'construction/u2-demo/functional-design',
      'construction/u2-demo/code-generation',
    ]) {
      await rm(`${recordPath}/${folder}/reviews`, { recursive: true, force: true });
    }
    const { exported } = buildReceipts(options());
    expect(exported.receipts.map((receipt) => receipt.key)).toEqual(['stages-done', 'decisions']);
    expect(exported.loops).toEqual([]);
    expect(exported.loopTotals.loops).toBe(0);
  });

  it('stops, naming the missing audit folder, and writes nothing (R-39)', async () => {
    await rm(`${recordPath}/audit`, { recursive: true });
    await expect(runReceipts(options())).rejects.toThrow(`${recordPath}/audit not found`);
    expect(existsSync(outputPath)).toBe(false);
  });

  it('stops when the state file cannot be counted', async () => {
    await writeFile(`${recordPath}/aidlc-state.md`, '## Stage Progress\nnot a stage line\n');
    await expect(runReceipts(options())).rejects.toThrow(
      /cannot be counted:\n {2}Line 2: malformed/,
    );
    expect(existsSync(outputPath)).toBe(false);
  });

  it('removes the temporary file and keeps the old export when the rename fails', async () => {
    await writeFile(outputPath, 'old export');
    const failingRename = vi.fn(async () => {
      throw new Error('EBUSY: file is open');
    });
    await expect(runReceipts(options({ rename: failingRename }))).rejects.toThrow(
      `Cannot write the receipts export ${outputPath}; the old export is kept`,
    );
    expect(await readFile(outputPath, 'utf8')).toBe('old export');
    expect((await readdir(dir)).sort()).toEqual(['receipts.json', 'record']);
  });

  it('warns when the record has uncommitted changes, and stops with no git commit', async () => {
    const warn = vi.fn();
    await runReceipts(options({ git: fakeGit(true), warn }));
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0]?.[0]).toMatch(/has uncommitted changes/);
    const noGit: GitReader = { head: () => undefined, isDirty: () => false };
    expect(() => buildReceipts(options({ git: noGit }))).toThrow(/No git repository/);
  });
});
