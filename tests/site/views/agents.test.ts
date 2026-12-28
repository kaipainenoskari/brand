import { describe, expect, it } from 'vitest';
import {
  agentLines,
  agentsView,
  agentSummaries,
  contextSummaries,
  hasAgentData,
} from '../../../src/lib/site/views/agents.ts';
import { fixtureSite } from '../fixture.ts';

const BLOB =
  'https://github.com/kaipainenoskari/brand/blob/fedcba9876543210fedcba9876543210fedcba98';
const TREE =
  'https://github.com/kaipainenoskari/brand/tree/fedcba9876543210fedcba9876543210fedcba98';
const R = 'tests/fixtures/record';

describe('agentSummaries', () => {
  it('groups by role and agent in order of first run, with display names and counts', async () => {
    const summaries = agentSummaries(await fixtureSite(), '/work');
    expect(summaries.map((s) => [s.role, s.name, s.runs.value])).toEqual([
      ['lead', 'orchestrator', 6],
      ['reviewer', 'product-lead', 3],
      ['reviewer', 'architecture-reviewer', 3],
      ['developer', 'developer', 1],
    ]);
  });

  it('links each agent to its first run in timeline order', async () => {
    const summaries = agentSummaries(await fixtureSite(), '/work');
    expect(summaries[2]?.href).toBe(
      `${BLOB}/${R}/construction/u1-demo/functional-design/reviews/review-01.md`,
    );
    expect(summaries[2]?.runs.key).toBe('agent:reviewer/aidlc-architecture-reviewer-agent.runs');
  });
});

describe('contextSummaries', () => {
  it('counts files by distinct href, linking one file or the record folder', async () => {
    const summaries = contextSummaries(await fixtureSite(), '/work');
    expect(summaries.map((s) => [s.label, s.files.value, s.href])).toEqual([
      ['state file', 1, `${BLOB}/${R}/aidlc-state.md`],
      ['step diary', 2, `${TREE}/${R}`],
      ['rules', 1, `${BLOB}/tests/fixtures/memory/team.md`],
      ['step outputs', 1, `${TREE}/${R}/construction/u1-demo/functional-design`],
    ]);
  });

  it('leaves out a label with no entries', async () => {
    const data = await fixtureSite();
    const exported = structuredClone(data.exported);
    exported.context = exported.context.filter((entry) => entry.label !== 'rules');
    expect(contextSummaries({ ...data, exported }, '/work').map((s) => s.label)).not.toContain(
      'rules',
    );
  });
});

describe('agentLines', () => {
  it('gives directs, writes and reads lines, each with a source link', async () => {
    const lines = agentLines(await fixtureSite());
    const text = lines.map((line) => `${line.from} ${line.verb} ${line.to}`);
    expect(text).toEqual([
      'orchestrator directs product-lead',
      'orchestrator directs architecture-reviewer',
      'orchestrator directs developer',
      'orchestrator writes state file',
      'orchestrator writes step diary',
      'product-lead reads state file',
      'product-lead reads step diary',
      'product-lead reads rules',
      'architecture-reviewer reads state file',
      'architecture-reviewer reads step diary',
      'architecture-reviewer reads step outputs',
      'developer reads state file',
      'developer reads step diary',
    ]);
    // Files link as a blob; the step-outputs folder links as a tree.
    expect(
      lines
        .filter((line) => line.to !== 'step outputs')
        .every((line) => line.href.startsWith(BLOB)),
    ).toBe(true);
    expect(lines.find((line) => line.to === 'step outputs')?.href).toBe(
      `${TREE}/${R}/construction/u1-demo/functional-design`,
    );
    expect(lines[0]?.href).toBe(`${BLOB}/${R}/ideation/intent-capture/reviews/review-01.md`);
  });

  it('gives only write lines for a lead-only export', async () => {
    const data = await fixtureSite();
    const exported = structuredClone(data.exported);
    exported.agents = exported.agents.filter((run) => run.role === 'lead');
    const leadOnly = {
      ...data,
      exported,
      index: {
        ...data.index,
        agentsByStep: new Map(
          [...data.index.agentsByStep].map(([k, v]) => [k, v.filter((run) => run.role === 'lead')]),
        ),
      },
    };
    expect(agentLines(leadOnly).map((line) => line.verb)).toEqual(['writes', 'writes']);
    expect(hasAgentData(exported)).toBe(false);
    expect(agentsView(leadOnly, '/work').agents.map((a) => a.name)).toEqual(['orchestrator']);
  });
});
