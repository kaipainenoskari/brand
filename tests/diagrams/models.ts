import { readFileSync } from 'node:fs';
import type { AgentGraphModel, ChartModel, GraphNode } from '../../src/lib/diagrams/types.ts';
import { receiptsExportSchema, type ReceiptsExport } from '../../src/lib/receipts/schema.ts';

/**
 * Synthetic models for the U6 tests (u6 unit-test-instructions "Helper"):
 * agent graphs, charts, and exports grown in memory from the site
 * fixture. No file is written.
 */

/**
 * An agent graph with `count` agents, the four context nodes, and lines from
 * the orchestrator and each agent, plus one line to a node that is not there.
 */
export function agentModel(count: number, name = (at: number) => `agent ${at}`): AgentGraphModel {
  const agents: GraphNode[] = Array.from({ length: count }, (_, at) => ({
    id: `a${at}`,
    label: name(at),
    kind: 'agent',
    num: { key: `agent:a${at}.runs`, value: at + 1 },
  }));
  const context: GraphNode[] = ['step outputs', 'rules', 'state file', 'step diary'].map(
    (label, at) => ({ id: `c${at}`, label, kind: 'context', num: { key: `ctx:c${at}`, value: 3 } }),
  );
  return {
    leads: [{ id: 'o', label: 'orchestrator', kind: 'lead' }],
    agents,
    context,
    lines: [
      ...agents.map((agent) => ({ from: 'o', verb: 'directs' as const, to: agent.id })),
      { from: 'o', verb: 'writes', to: 'c2' },
      ...agents.map((agent) => ({ from: agent.id, verb: 'reads' as const, to: 'c0' })),
      { from: 'o', verb: 'reads', to: 'missing' },
    ],
  };
}

/** A chart of `steps` steps: three straight running series, two phase bands, and an optional marker. */
export function chartModel(steps: number, marker?: number): ChartModel {
  const run = (step: number) => Array.from({ length: steps }, (_, at) => (at + 1) * step);
  const third = Math.max(1, Math.floor(steps / 3));
  const values = { decisions: run(3), raised: run(2), settled: run(1) };
  return {
    steps,
    series: (['decisions', 'raised', 'settled'] as const).map((name) => ({
      name,
      values: values[name],
      end: { key: `total:${name}`, value: values[name].at(-1) ?? 0 },
    })),
    bands: [
      { name: 'Ideation', first: 0, last: Math.min(steps - 1, third - 1) },
      ...(steps > third
        ? [{ name: 'Inception and Construction', first: third, last: steps - 1 }]
        : []),
    ],
    ...(marker === undefined ? {} : { marker: { index: marker, label: 'this step' } }),
  };
}

const FIXTURE = 'tests/fixtures/site/receipts.json';

/** A fresh copy of the site fixture export, validated by the schema. */
export function fixtureExport(): ReceiptsExport {
  return receiptsExportSchema.parse(JSON.parse(readFileSync(FIXTURE, 'utf8')));
}

/**
 * The site fixture grown in memory to `steps` reviewed steps: each copied step
 * gets its own loop and one READY lap. The export's totals are not recounted.
 */
export function syntheticExport(steps: number): ReceiptsExport {
  const exported = fixtureExport();
  const template = exported.timeline[0];
  const loop = exported.loops[0];
  const lap = exported.laps[0];
  if (template === undefined || loop === undefined || lap === undefined) {
    throw new Error('the site fixture has no step, loop or lap');
  }
  for (let n = 0; exported.loops.length < steps; n += 1) {
    const stepKey = `ideation/grown-${n}#1`;
    exported.timeline.push({ ...template, stepKey, order: exported.timeline.length });
    exported.loops.push({ ...loop, stepKey });
    exported.laps.push({ ...lap, stepKey, lapRef: `${stepKey}/lap-1` });
  }
  return exported;
}

/** The hostile names `hostileExport` puts in its step names. */
export const HOSTILE = ['}', '{', '<', '"', '*/', '</style>'] as const;

/** The site fixture with every step name made of hostile text. */
export function hostileExport(): ReceiptsExport {
  const exported = fixtureExport();
  exported.timeline = exported.timeline.map((step, index) => ({
    ...step,
    stageName: `x${HOSTILE[index % HOSTILE.length] ?? ''}${HOSTILE.join('')}`,
  }));
  return exported;
}
