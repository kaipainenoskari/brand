import { describe, expect, it } from 'vitest';
import {
  GENERAL_AGENT_GRAPH,
  GRAPH_SENTENCES,
  LOOP_MOMENTS,
} from '../../src/lib/diagrams/general.ts';

// u6 BR4.1, NFR7.8: the general diagrams carry role names only, and no number.

const allText = [
  GENERAL_AGENT_GRAPH.lead,
  ...GENERAL_AGENT_GRAPH.agents,
  GENERAL_AGENT_GRAPH.record,
  ...GENERAL_AGENT_GRAPH.lines.flatMap((line) => [line.from, line.verb, line.to]),
  ...GRAPH_SENTENCES,
  ...LOOP_MOMENTS,
];

describe('the general agent graph', () => {
  it('has the five listed nodes', () => {
    expect([
      GENERAL_AGENT_GRAPH.lead,
      ...GENERAL_AGENT_GRAPH.agents,
      GENERAL_AGENT_GRAPH.record,
    ]).toEqual([
      'Orchestrator',
      'Lead agent',
      'Reviewer agent',
      'Developer agent',
      'Shared record',
    ]);
  });

  it('has the orchestrator direct each agent and write the record, and each agent read it', () => {
    const lines = GENERAL_AGENT_GRAPH.lines.map((line) => `${line.from} ${line.verb} ${line.to}`);
    expect(lines).toEqual([
      'Orchestrator directs Lead agent',
      'Orchestrator directs Reviewer agent',
      'Orchestrator directs Developer agent',
      'Orchestrator writes Shared record',
      'Lead agent reads Shared record',
      'Reviewer agent reads Shared record',
      'Developer agent reads Shared record',
    ]);
  });

  it('uses only the three verbs', () => {
    for (const line of GENERAL_AGENT_GRAPH.lines) {
      expect(['directs', 'writes', 'reads']).toContain(line.verb);
    }
  });

  it('names only nodes that exist', () => {
    const nodes = new Set([
      GENERAL_AGENT_GRAPH.lead,
      ...GENERAL_AGENT_GRAPH.agents,
      GENERAL_AGENT_GRAPH.record,
    ]);
    for (const line of GENERAL_AGENT_GRAPH.lines) {
      expect(nodes.has(line.from), line.from).toBe(true);
      expect(nodes.has(line.to), line.to).toBe(true);
    }
  });
});

describe('the graph in sentences', () => {
  it('has one sentence per knot, which names every knot it is connected to', () => {
    const { lead, agents, record, lines } = GENERAL_AGENT_GRAPH;
    const names = [lead, ...agents, record];
    expect(GRAPH_SENTENCES).toHaveLength(names.length);
    names.forEach((name, index) => {
      const said = GRAPH_SENTENCES[index]!.toLowerCase();
      expect(said).toContain(name.toLowerCase());
      for (const { from, to } of lines.filter((line) => line.from === name || line.to === name)) {
        const other = (from === name ? to : from).toLowerCase();
        const all =
          agents.some((agent) => agent.toLowerCase() === other) && said.includes('every agent');
        expect(all || said.includes(other), `${said} / ${other}`).toBe(true);
      }
    });
  });
});

describe('the general loop', () => {
  it('goes round once for the problem and once for the fix, and ends with a person', () => {
    expect(LOOP_MOMENTS).toEqual(['Write', 'Problem found', 'Fix', 'Passed', 'Oskari approves']);
  });

  it('holds no digit anywhere', () => {
    for (const text of allText) {
      expect(/\d/.test(text), `"${text}" holds a digit`).toBe(false);
    }
  });
});
