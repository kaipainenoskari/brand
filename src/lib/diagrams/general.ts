/**
 * The general diagrams' constants (u6 Q3 A, BR4.1): role names, line verbs
 * and the loop's parts, with no numbers. They are drawn at three sizes from
 * this one file. Every word here is on the NFR7.8 pre-launch content review
 * list, with `src/lib/site/copy.ts`.
 */

export type GeneralVerb = 'directs' | 'writes' | 'reads';

export interface GeneralAgentGraph {
  lead: string;
  agents: readonly string[];
  record: string;
  lines: readonly { from: string; verb: GeneralVerb; to: string }[];
}

const LEAD = 'orchestrator';
const AGENTS = ['lead agent', 'reviewer agent', 'developer agent'] as const;
const RECORD = 'shared record';

export const GENERAL_AGENT_GRAPH: GeneralAgentGraph = {
  lead: LEAD,
  agents: AGENTS,
  record: RECORD,
  lines: [
    ...AGENTS.map((agent) => ({ from: LEAD, verb: 'directs' as const, to: agent })),
    { from: LEAD, verb: 'writes', to: RECORD },
    ...AGENTS.map((agent) => ({ from: agent, verb: 'reads' as const, to: RECORD })),
  ],
};

export interface GeneralLoop {
  /** The three parts of the ring, in order. */
  parts: readonly ['verify', 'problem found', 'fix'];
  entry: string;
  exit: string;
}

export const GENERAL_LOOP: GeneralLoop = {
  parts: ['verify', 'problem found', 'fix'],
  entry: 'agent writes',
  exit: 'Oskari reviews → next loop',
};
