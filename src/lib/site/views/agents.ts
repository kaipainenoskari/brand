import { buildRecordTreeUrl, buildRecordUrl } from '../../receipts/link.ts';
import type { ShownNumber } from '../../receipts/proof.ts';
import { CONTEXT_LABELS, type AgentRun } from '../../receipts/schema.ts';
import { hasAgentData } from '../guide-check.ts';
import { displayAgentName } from '../names.ts';
import { shown } from '../shown.ts';
import type { AgentLine, AgentsView, AgentSummary, ContextSummary, SiteData } from '../types.ts';

/**
 * The agent views (W2; FR2.8; mockups H3): who worked on the build, the
 * shared context they used, and the lines of the agent graph. Every count is
 * a ShownNumber; every line carries a link to the record file it comes from.
 */

export { hasAgentData };

const STEP_OUTPUTS = 'step outputs';

/** The runs in timeline order (steps by `order`, runs in export order within a step). */
function runsInTimelineOrder(data: SiteData): AgentRun[] {
  return data.exported.timeline.flatMap((step) => [
    ...(data.index.agentsByStep.get(step.stepKey) ?? []),
  ]);
}

/** One summary per role and agent, in order of first run. */
export function agentSummaries(data: SiteData, page: string): AgentSummary[] {
  const seen = new Set<string>();
  const summaries: AgentSummary[] = [];
  for (const run of runsInTimelineOrder(data)) {
    const id = `${run.role}/${run.agent}`;
    if (seen.has(id)) {
      continue;
    }
    seen.add(id);
    const runs = shown(page, { kind: 'agent', role: run.role, agent: run.agent }, 'times');
    if (runs !== undefined) {
      summaries.push({
        role: run.role,
        agent: run.agent,
        name: displayAgentName(run.agent),
        runs,
        href: runs.href,
      });
    }
  }
  return summaries;
}

/** One summary per context label the export has, in the schema's label order. */
export function contextSummaries(data: SiteData, page: string): ContextSummary[] {
  const summaries: ContextSummary[] = [];
  for (const label of CONTEXT_LABELS) {
    if (!data.exported.context.some((entry) => entry.label === label)) {
      continue;
    }
    const files: ShownNumber | undefined = shown(page, { kind: 'context', label }, 'files');
    if (files !== undefined) {
      summaries.push({ label, files, href: files.href });
    }
  }
  return summaries;
}

/**
 * The agent graph as lines (mockups H3): each lead agent `directs` each
 * other agent; the lead `writes` the state file and the step diaries; each
 * other agent `reads` the context of the steps it worked on. Each line links
 * the first record file that shows it.
 */
export function agentLines(data: SiteData): AgentLine[] {
  const runs = runsInTimelineOrder(data);
  const leads = [...new Set(runs.filter((run) => run.role === 'lead').map((run) => run.agent))];
  const others = new Map<string, AgentRun>();
  for (const run of runs) {
    if (run.role !== 'lead' && !others.has(run.agent)) {
      others.set(run.agent, run);
    }
  }
  // "step outputs" entries are step folders (u3 R-34): they link as a tree.
  const link = (path: string, label?: string) =>
    label === STEP_OUTPUTS
      ? buildRecordTreeUrl(data.commit, path)
      : buildRecordUrl(data.commit, path);
  const firstContext = (label: string, steps?: ReadonlySet<string>) =>
    data.exported.timeline
      .flatMap((step) => data.exported.context.filter((entry) => entry.stepKey === step.stepKey))
      .find((entry) => entry.label === label && (steps === undefined || steps.has(entry.stepKey)));

  const lines: AgentLine[] = [];
  for (const lead of leads) {
    const from = displayAgentName(lead);
    for (const [agent, run] of others) {
      lines.push({
        from,
        verb: 'directs',
        to: displayAgentName(agent),
        href: link(run.recordHref),
      });
    }
    for (const label of ['state file', 'step diary'] as const) {
      const entry = firstContext(label);
      if (entry !== undefined) {
        lines.push({ from, verb: 'writes', to: label, href: link(entry.recordHref) });
      }
    }
  }
  for (const agent of others.keys()) {
    const steps = new Set(runs.filter((run) => run.agent === agent).map((run) => run.stepKey));
    for (const label of CONTEXT_LABELS) {
      const entry = firstContext(label, steps);
      if (entry !== undefined) {
        lines.push({
          from: displayAgentName(agent),
          verb: 'reads',
          to: label,
          href: link(entry.recordHref, label),
        });
      }
    }
  }
  return lines;
}

/** The `#agent-graph` guide block and the Work section's data. */
export function agentsView(data: SiteData, page: string): AgentsView {
  return {
    agents: agentSummaries(data, page),
    context: contextSummaries(data, page),
    lines: agentLines(data),
  };
}
