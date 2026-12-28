import { beforeAll, describe, expect, it } from 'vitest';
import type { ReceiptsExport } from '../../src/lib/receipts/schema.ts';
import { guideProblems, hasAgentData, workedStepProblem } from '../../src/lib/site/guide-check.ts';
import type { Guide, Note } from '../../src/lib/writing/types.ts';
import { copyExport, fixtureInput } from './fixture.ts';

/*
 * The broken variants are built in memory from the loaded fixture guides:
 * U4's `loadWriting` refuses a folder without exactly one guide per anchor,
 * so a folder per variant would never reach this check.
 */

let guides: Guide[];
let notes: Note[];
let exported: ReceiptsExport;

beforeAll(async () => {
  const input = await fixtureInput();
  guides = [...input.writing.guides];
  notes = [...input.writing.notes];
  exported = input.exported;
});

function loopGuide(): Guide {
  const guide = guides.find((item) => item.workAnchor === '#loop');
  if (guide === undefined) {
    throw new Error('the fixture has no #loop guide');
  }
  return guide;
}

function withWorkedStep(stepKey: string, extra: Partial<Guide> = {}): Guide[] {
  return guides.map((guide) =>
    guide.workAnchor === '#loop' ? { ...guide, workedStep: stepKey, ...extra } : guide,
  );
}

describe('guideProblems', () => {
  it('passes the fixture guides, whose worked step ends approved', () => {
    expect(loopGuide().workedStep).toBe('ideation/intent-capture#1');
    expect(guideProblems(guides, notes, exported)).toEqual([]);
  });

  it('refuses a worked step that is not in the export', () => {
    const problems = guideProblems(withWorkedStep('ideation/nowhere#1'), notes, exported);
    expect(problems).toEqual([
      {
        file: loopGuide().file,
        field: 'workedStep',
        stepKey: 'ideation/nowhere#1',
        message: "the worked step must end at Oskari's approval: not in the export",
      },
    ]);
  });

  it('refuses a worked step that was not reviewed', () => {
    const problems = guideProblems(withWorkedStep('ideation/rough-mockups#2'), notes, exported);
    expect(problems.map((problem) => problem.message)).toEqual([
      "the worked step must end at Oskari's approval: not reviewed",
    ]);
  });

  it('refuses a worked step that moved on with no gate, naming the exit and no approval', () => {
    const problems = guideProblems(
      withWorkedStep('construction/u1-demo/functional-design#1'),
      notes,
      exported,
    );
    expect(problems.map((problem) => problem.message)).toEqual([
      "the worked step must end at Oskari's approval: the record shows exit no-gate, no approval",
    ]);
  });

  it('refuses a worked step fixed but not checked again, naming its approval kind', () => {
    const problems = guideProblems(
      withWorkedStep('construction/u1-demo/code-generation#1'),
      notes,
      exported,
    );
    expect(problems.map((problem) => problem.message)).toEqual([
      "the worked step must end at Oskari's approval: the record shows exit not-checked-again, approval plan",
    ]);
  });

  it('checks a draft guide the same way', () => {
    const problems = guideProblems(
      withWorkedStep('inception/requirements-analysis#1', { draft: true }),
      notes,
      exported,
    );
    expect(problems.map((problem) => problem.message)).toEqual([
      "the worked step must end at Oskari's approval: the record shows exit waiting, no approval",
    ]);
  });

  it('refuses the slug index for a guide and for a note', () => {
    const indexNote = { ...notes[0]!, slug: 'index', file: 'notes/index.md' };
    const indexGuide = { ...guides[0]!, slug: 'index', file: 'guides/index.md' };
    const problems = guideProblems([indexGuide, ...guides.slice(1)], [indexNote], exported);
    expect(problems).toEqual([
      {
        file: 'guides/index.md',
        message: "the slug 'index' is refused: /guides/index would shadow the Guides page",
      },
      {
        file: 'notes/index.md',
        message: "the slug 'index' is refused: /guides/index would shadow the Guides page",
      },
    ]);
  });

  it('refuses the agent-graph guide when the export has only lead runs', () => {
    const leadOnly = copyExport(exported);
    leadOnly.agents = leadOnly.agents.filter((run) => run.role === 'lead');
    const graph = guides.find((guide) => guide.workAnchor === '#agent-graph')!;
    expect(guideProblems(guides, notes, leadOnly)).toEqual([
      { file: graph.file, message: `no agent data in the export for ${graph.file}` },
    ]);
  });

  it('collects the problems from several guides at once', () => {
    const leadOnly = copyExport(exported);
    leadOnly.agents = [];
    const problems = guideProblems(withWorkedStep('ideation/nowhere#1'), notes, leadOnly);
    expect(problems).toHaveLength(2);
    expect(new Set(problems.map((problem) => problem.file)).size).toBe(2);
  });
});

describe('workedStepProblem and hasAgentData', () => {
  it('gives undefined for an approved step', () => {
    expect(workedStepProblem('ideation/intent-capture#1', exported)).toBeUndefined();
  });

  it('names a reopened exit', () => {
    expect(workedStepProblem('ideation/rough-mockups#1', exported)).toBe(
      'the record shows exit reopened, no approval',
    );
  });

  it('finds agent data only beyond the lead runs', () => {
    expect(hasAgentData(exported)).toBe(true);
    expect(hasAgentData({ agents: [] })).toBe(false);
  });
});
