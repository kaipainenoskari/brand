import { describe, expect, it } from 'vitest';
import {
  phaseTitle,
  timelineGroups,
  timelineStepView,
} from '../../../src/lib/site/views/timeline.ts';
import { fixtureSite } from '../fixture.ts';

describe('timelineGroups', () => {
  it('groups by phase in export order, with Construction pieces and group counts', async () => {
    const groups = timelineGroups(await fixtureSite());
    expect(groups.map((group) => [group.title, group.steps.length, group.pieces.length])).toEqual([
      ['Ideation', 3, 0],
      ['Inception', 1, 0],
      ['Construction', 0, 1],
    ]);
    expect(groups[0]?.counts.map((count) => [count.key, count.value])).toEqual([
      ['group:ideation.steps', 3],
      ['group:ideation.decisions', 3],
      ['group:ideation.findings', 2],
    ]);
    const piece = groups[2]?.pieces[0];
    expect(piece?.title).toBe('Demo piece');
    expect(piece?.steps.map((step) => step.stepName)).toEqual([
      'Functional Design',
      'Code Generation',
    ]);
    expect(piece?.counts[0]).toMatchObject({ key: 'group:construction/u1-demo.steps', value: 2 });
  });

  it('names a piece from its slug when step-lines.yaml has no name', async () => {
    const data = await fixtureSite();
    const groups = timelineGroups({ ...data, stepLines: { ...data.stepLines, units: {} } });
    expect(groups[2]?.pieces[0]?.title).toBe('Demo');
  });

  it('keeps pieces in first-appearance order and leaves out an empty phase', async () => {
    const data = await fixtureSite();
    const exported = structuredClone(data.exported);
    const [first, second] = exported.timeline.splice(4, 2);
    exported.timeline.push({ ...second!, unit: 'u2-other' }, first!);
    const groups = timelineGroups({ ...data, exported });
    expect(groups.map((group) => group.phase)).not.toContain('operation');
    expect(groups[2]?.pieces.map((piece) => piece.unit)).toEqual(['u2-other', 'u1-demo']);
    expect(groups[2]?.pieces[0]?.title).toBe('Other');
  });

  it('capitalises a phase name', () => {
    expect(phaseTitle('construction')).toBe('Construction');
  });
});

describe('timelineStepView', () => {
  it('shows the line and a reviewed loop line with an approval', async () => {
    const data = await fixtureSite();
    const view = timelineStepView(data, data.exported.timeline[0]!);
    expect(view.line).toBe('Settled who the site is for.');
    expect(view.fallbackCounts).toEqual([]);
    expect(view.loop.reviewed).toBe(true);
    expect(view.loop.approval.text).toBe('approved by a human (gate)');
    expect(view.findingsId).toBe('findings-ideation-intent-capture-1');
    expect(view.agents.map((agent) => [agent.role, agent.name, agent.runs.value])).toEqual([
      ['lead', 'orchestrator', 1],
      ['reviewer', 'product-lead', 1],
    ]);
    expect(view.agents[1]?.runs.key).toBe(
      'agent:reviewer/aidlc-product-lead-agent@ideation/intent-capture#1.runs',
    );
  });

  it('marks a reopened step at attempt 2 and shows counts for a missing line', async () => {
    const data = await fixtureSite();
    const view = timelineStepView(data, data.exported.timeline[2]!);
    expect(view.stepName).toBe('Rough Mockups (attempt 2)');
    expect(view.line).toBeNull();
    expect(view.fallbackCounts.map((count) => count.key)).toEqual([
      'step:ideation/rough-mockups#2.decisions',
      'step:ideation/rough-mockups#2.findings',
    ]);
    expect(view.loop.reviewed).toBe(false);
    expect(view.findingsId).toBeNull();
  });

  it('draws a TODO: line as missing', async () => {
    const data = await fixtureSite();
    const view = timelineStepView(data, data.exported.timeline[4]!);
    expect(view.line).toBeNull();
    expect(view.fallbackCounts).toHaveLength(2);
    expect(view.agents.map((agent) => [agent.name, agent.runs.value])).toEqual([
      ['orchestrator', 1],
      ['architecture-reviewer', 2],
    ]);
  });

  it('says waiting for a waiting step, and reviewed with 0 findings for an empty review', async () => {
    const data = await fixtureSite();
    expect(timelineStepView(data, data.exported.timeline[3]!).loop.approval.kind).toBe('waiting');
    const empty = timelineStepView(data, data.exported.timeline[1]!);
    expect(empty.loop.reviewed).toBe(true);
    expect(empty.loop.findings?.value).toBe(0);
    expect(empty.findingsId).toBeNull();
  });
});
