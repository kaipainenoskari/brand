import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  agentRuns,
  LEAD_AGENT,
  parseBuildsOn,
  readDeveloper,
  sharedContext,
  stepOutputs,
  type AgentStep,
} from '../../src/lib/receipts/facts/agents.ts';

const R = 'tests/fixtures/record';
const STATE = `${R}/aidlc-state.md`;

function step(key: string, stage: string, folder: string): AgentStep {
  return { stepKey: key, stage, recordPath: `${R}/${folder}` };
}

function file(relative: string): { path: string; text: string } {
  const path = `${R}/${relative}`;
  return { path, text: readFileSync(path, 'utf8') };
}

const codeStep = step(
  'construction/u1-demo/code-generation#1',
  'code-generation',
  'construction/u1-demo/code-generation',
);

const earlier: AgentStep[] = [
  step('ideation/intent-capture#1', 'intent-capture', 'ideation/intent-capture'),
  step('ideation/rough-mockups#1', 'rough-mockups', 'ideation/rough-mockups'),
  step('inception/refined-mockups#1', 'refined-mockups', 'inception/refined-mockups'),
  step('inception/units-generation#1', 'units-generation', 'inception/units-generation'),
  step(
    'construction/u1-demo/functional-design#1',
    'functional-design',
    'construction/u1-demo/functional-design',
  ),
  step('construction/u1-demo/nfr-design#1', 'nfr-design', 'construction/u1-demo/nfr-design'),
];

describe('agentRuns (R-33)', () => {
  it('gives the lead, a reviewer per review file and the developer of a code-generation step', () => {
    const runs = agentRuns(
      codeStep,
      STATE,
      [
        {
          reviewer: 'aidlc-architecture-reviewer-agent',
          reviewHref: `${codeStep.recordPath}/reviews/review-01.md`,
        },
        {
          reviewer: 'aidlc-architecture-reviewer-agent',
          reviewHref: `${codeStep.recordPath}/reviews/review-02.md`,
        },
      ],
      file('construction/u1-demo/code-generation/code-summary.md'),
    );
    expect(runs.map((run) => [run.runRef, run.role, run.agent, run.kind])).toEqual([
      ['construction/u1-demo/code-generation#1/lead-1', 'lead', 'orchestrator', 'stage-lead'],
      [
        'construction/u1-demo/code-generation#1/reviewer-1',
        'reviewer',
        'aidlc-architecture-reviewer-agent',
        'review-pass',
      ],
      [
        'construction/u1-demo/code-generation#1/reviewer-2',
        'reviewer',
        'aidlc-architecture-reviewer-agent',
        'review-pass',
      ],
      [
        'construction/u1-demo/code-generation#1/developer-1',
        'developer',
        'aidlc-developer-agent',
        'code-build',
      ],
    ]);
  });

  it('names each agent in its linked file; the lead links to the state file (FR2.8)', () => {
    const runs = agentRuns(
      codeStep,
      STATE,
      [
        {
          reviewer: 'aidlc-architecture-reviewer-agent',
          reviewHref: `${codeStep.recordPath}/reviews/review-01.md`,
        },
      ],
      file('construction/u1-demo/code-generation/code-summary.md'),
    );
    for (const run of runs) {
      if (run.agent === LEAD_AGENT) {
        expect(run.recordHref).toBe(STATE);
      } else {
        expect(readFileSync(run.recordHref, 'utf8')).toContain(run.agent);
      }
    }
  });

  it('draws no developer run without the Developer line', () => {
    const u2 = step(
      'construction/u2-demo/code-generation#1',
      'code-generation',
      'construction/u2-demo/code-generation',
    );
    const runs = agentRuns(
      u2,
      STATE,
      [],
      file('construction/u2-demo/code-generation/code-summary.md'),
    );
    expect(runs.map((run) => run.role)).toEqual(['lead']);
  });

  it('draws no developer run outside code-generation, even with the line', () => {
    const fd = step(
      'construction/u1-demo/functional-design#1',
      'functional-design',
      'construction/u1-demo/functional-design',
    );
    const runs = agentRuns(fd, STATE, [], { path: 'x.md', text: '**Developer:** someone\n' });
    expect(runs.map((run) => run.role)).toEqual(['lead']);
  });
});

describe('readDeveloper', () => {
  it('takes the first word after the line, without trailing punctuation', () => {
    expect(readDeveloper('**Developer:** aidlc-developer-agent (notes)\n', 'x.md')).toBe(
      'aidlc-developer-agent',
    );
    expect(readDeveloper('**Developer:** aidlc-developer-agent.\n', 'x.md')).toBe(
      'aidlc-developer-agent',
    );
  });

  it('is null with no line', () => {
    expect(readDeveloper('# Summary\n', 'x.md')).toBeNull();
  });

  it('stops on a developer that is not a slug', () => {
    expect(() => readDeveloper('\n**Developer:** Dev<b>\n', 'r/code-summary.md')).toThrow(
      'r/code-summary.md:2: developer "Dev<b>" is not a lower-case slug',
    );
  });
});

describe('parseBuildsOn', () => {
  it('reads the backticked paths of the line and its following bullets only', () => {
    const text = [
      'Intro `not/this.md`.',
      'Builds on:',
      '- `a/one.md`',
      '- `b/` and `c/two.md`',
      '',
      '- `d/after-a-blank.md`',
      'Builds on: `e/three.md`',
    ].join('\r\n');
    expect(parseBuildsOn(text)).toEqual(['a/one.md', 'b/', 'c/two.md', 'e/three.md']);
  });
});

describe('stepOutputs (R-34)', () => {
  const exists = (path: string): boolean => existsSync(path);

  it('takes existing earlier step folders, deduplicated, in timeline order', () => {
    const outputs = stepOutputs(
      R,
      [file('construction/u1-demo/code-generation/code-summary.md')],
      earlier,
      exists,
    );
    expect(outputs).toEqual([
      `${R}/ideation/intent-capture`,
      `${R}/construction/u1-demo/functional-design`,
      `${R}/construction/u1-demo/nfr-design`,
    ]);
  });

  it('never takes a later step, a missing file or a path outside the record', () => {
    const outputs = stepOutputs(
      R,
      [file('construction/u1-demo/code-generation/code-summary.md')],
      earlier,
      exists,
    );
    expect(outputs.join(' ')).not.toMatch(/u2-demo|u9-none|docs/);
  });

  it('takes a repo path under the record, and refuses .. and absolute paths', () => {
    const text = `Builds on: \`${R}/inception/refined-mockups/\`, \`../record/ideation/rough-mockups/\` and \`/etc/x\`.`;
    expect(stepOutputs(R, [{ path: 'x.md', text }], earlier, exists)).toEqual([
      `${R}/inception/refined-mockups`,
    ]);
  });

  it('gives nothing when the folder does not exist', () => {
    const text = 'Builds on: `ideation/intent-capture/`.';
    expect(stepOutputs(R, [{ path: 'x.md', text }], earlier, () => false)).toEqual([]);
  });
});

describe('sharedContext (R-34)', () => {
  it('lists the state file, the diary, the rules and the step outputs with keys', () => {
    const context = sharedContext('inception/refined-mockups#1', {
      stateHref: STATE,
      diaryHref: `${R}/inception/refined-mockups/memory.md`,
      rulesHrefs: ['tests/fixtures/memory/team.md'],
      outputHrefs: [`${R}/ideation/intent-capture`],
    });
    expect(context.map((entry) => [entry.contextKey, entry.recordHref])).toEqual([
      ['inception/refined-mockups#1/state file/1', STATE],
      ['inception/refined-mockups#1/step diary/1', `${R}/inception/refined-mockups/memory.md`],
      ['inception/refined-mockups#1/rules/1', 'tests/fixtures/memory/team.md'],
      ['inception/refined-mockups#1/step outputs/1', `${R}/ideation/intent-capture`],
    ]);
  });

  it('leaves out the diary when there is none', () => {
    const context = sharedContext('ideation/x#1', {
      stateHref: STATE,
      diaryHref: null,
      rulesHrefs: [],
      outputHrefs: [],
    });
    expect(context.map((entry) => entry.label)).toEqual(['state file']);
  });
});
