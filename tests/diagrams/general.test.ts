import { describe, expect, it } from 'vitest';
import { GENERAL_AGENT_GRAPH, GENERAL_LOOP } from '../../src/lib/diagrams/general.ts';

// u6 BR4.1, NFR7.8: the general diagrams carry role names only, and no number.

const allText = [
  GENERAL_AGENT_GRAPH.lead,
  ...GENERAL_AGENT_GRAPH.agents,
  GENERAL_AGENT_GRAPH.record,
  ...GENERAL_AGENT_GRAPH.lines.flatMap((line) => [line.from, line.verb, line.to]),
  ...GENERAL_LOOP.parts,
  GENERAL_LOOP.entry,
  GENERAL_LOOP.exit,
];

describe('the general agent graph', () => {
  it('has the five listed nodes', () => {
    expect([
      GENERAL_AGENT_GRAPH.lead,
      ...GENERAL_AGENT_GRAPH.agents,
      GENERAL_AGENT_GRAPH.record,
    ]).toEqual([
      'orchestrator',
      'lead agent',
      'reviewer agent',
      'developer agent',
      'shared record',
    ]);
  });

  it('has the orchestrator direct each agent and write the record, and each agent read it', () => {
    const lines = GENERAL_AGENT_GRAPH.lines.map((line) => `${line.from} ${line.verb} ${line.to}`);
    expect(lines).toEqual([
      'orchestrator directs lead agent',
      'orchestrator directs reviewer agent',
      'orchestrator directs developer agent',
      'orchestrator writes shared record',
      'lead agent reads shared record',
      'reviewer agent reads shared record',
      'developer agent reads shared record',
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

describe('the general loop', () => {
  it('has the three parts, the entry and the exit', () => {
    expect(GENERAL_LOOP.parts).toEqual(['verify', 'problem found', 'fix']);
    expect(GENERAL_LOOP.entry).toBe('agent writes');
    expect(GENERAL_LOOP.exit).toBe('Oskari reviews → next loop');
  });

  it('holds no digit anywhere', () => {
    for (const text of allText) {
      expect(/\d/.test(text), `"${text}" holds a digit`).toBe(false);
    }
  });
});
