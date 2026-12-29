/**
 * The general diagrams' constants (u6 Q3 A, BR4.1; reading pages design):
 * role names, line verbs and the loop's parts, with no numbers. Every word
 * here is on the NFR7.8 pre-launch content review list, with
 * `src/lib/site/copy.ts`.
 */

export type GeneralVerb = 'directs' | 'writes' | 'reads';

export interface GeneralAgentGraph {
  lead: string;
  agents: readonly string[];
  record: string;
  lines: readonly { from: string; verb: GeneralVerb; to: string }[];
}

const LEAD = 'Orchestrator';
const AGENTS = ['Lead agent', 'Reviewer agent', 'Developer agent'] as const;
const RECORD = 'Shared record';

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

/** What each knot of the graph is connected to: lead, agents, record. */
export const GRAPH_SENTENCES: readonly string[] = [
  'The orchestrator directs every agent and writes the shared record.',
  ...AGENTS.map(
    (agent) =>
      `The ${agent.toLowerCase()} is directed by the orchestrator and reads the shared record.`,
  ),
  'The shared record is written by the orchestrator and read by every agent.',
];

/** The moments of one loop, in order, as the guide's drawing names them. */
export const LOOP_MOMENTS = ['Write', 'Problem found', 'Fix', 'Passed', 'Oskari approves'] as const;
