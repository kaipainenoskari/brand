import { describe, expect, it } from 'vitest';
import { layoutAgentGraph } from '../../src/lib/diagrams/layout-agent-graph.ts';
import { layoutLoopChart } from '../../src/lib/diagrams/layout-loop-chart.ts';
import { stillPicture } from '../../src/lib/diagrams/still.ts';
import { buildThread } from '../../src/lib/diagrams/thread.ts';
import type { DiagramLayout } from '../../src/lib/diagrams/types.ts';
import { agentModel, chartModel } from './models.ts';
import { STEPS } from './thread-steps.ts';

// u6 NFR1.11 (the element budget): the thread's still picture is a few long
// lines, so only the agent graph and the chart grow with the build.

function count(layout: DiagramLayout): number {
  // Every part, the defs' own children included.
  const walk = (parts: DiagramLayout['parts']): number =>
    parts.reduce((sum, part) => sum + 1 + walk(part.children ?? []), 0);
  return walk(layout.parts) + 1;
}

describe('the element budget', () => {
  it('keeps the agent graph and chart of a large build under Work’s limit', () => {
    const graph = agentModel(15);
    const chart = chartModel(150);
    const total =
      count(layoutAgentGraph(graph, 'wide')) +
      count(layoutAgentGraph(graph, 'phone')) +
      count(layoutLoopChart(chart, 'full', 'wide')) +
      count(layoutLoopChart(chart, 'full', 'phone'));
    expect(total).toBeLessThan(2000);
  });

  it('draws ten times the steps with the same number of lines', () => {
    const many = Array.from({ length: 10 }, () => STEPS).flat();
    expect(stillPicture(buildThread(many)).lines.length).toBeLessThanOrEqual(6);
  });
});
