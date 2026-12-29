import { describe, expect, it } from 'vitest';
import { labelBoxes, layoutAgentGraph } from '../../src/lib/diagrams/layout-agent-graph.ts';
import type { Breakpoint } from '../../src/lib/diagrams/types.ts';
import { agentModel } from './models.ts';
import { outside, placed } from './parts.ts';

// u6 FR2.8, BR3.4, NFR1.8, NFR4.3.

const BPS: Breakpoint[] = ['wide', 'phone'];

function overlaps(boxes: ReturnType<typeof labelBoxes>): number {
  let count = 0;
  boxes.forEach((a, i) =>
    boxes.slice(i + 1).forEach((b) => {
      if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) count += 1;
    }),
  );
  return count;
}

describe('layoutAgentGraph', () => {
  it.each(BPS)('fits 8 agents inside the %s viewBox', (bp) => {
    const result = layoutAgentGraph(agentModel(8), bp);
    expect(outside(result)).toEqual([]);
    expect(labelBoxes(result)).toHaveLength(13);
  });

  it.each([1, 15])('fits %i agents, with no two nodes overlapping', (count) => {
    for (const bp of BPS) {
      const result = layoutAgentGraph(agentModel(count), bp);
      expect(outside(result), bp).toEqual([]);
      expect(overlaps(labelBoxes(result)), bp).toBe(0);
    }
  });

  it('draws every line with its verb as its class, and skips a line to a missing node', () => {
    const model = agentModel(3);
    const result = layoutAgentGraph(model, 'wide');
    const lines = placed(result).filter(({ part }) => part.tag === 'line');
    expect(lines).toHaveLength(model.lines.length - 1);
    expect(lines.map(({ part }) => part.classes)).toEqual(
      model.lines.slice(0, -1).map((line) => ['ln', line.verb]),
    );
    for (const { part } of lines) {
      expect(part.attrs['marker-end']).toBe('url(#ag-wide-arrow)');
    }
  });

  it('cuts a 30-character agent name and reports it', () => {
    const long = 'a-very-long-agent-name-of-thirty';
    const result = layoutAgentGraph(
      agentModel(2, (at) => (at === 0 ? long : 'short')),
      'wide',
    );
    expect(result.cuts).toEqual([long]);
    const labels = placed(result).filter(({ part }) => part.classes.includes('lb'));
    expect(labels.some(({ part }) => part.text?.endsWith('…'))).toBe(true);
  });

  it('on phones, keeps every line off the knots it does not touch', () => {
    const model = agentModel(3);
    // Every agent reads everything, as in the real build.
    const lines = [
      ...model.lines.slice(0, -1),
      ...model.agents.flatMap((agent) =>
        model.context.map((node) => ({ from: agent.id, verb: 'reads' as const, to: node.id })),
      ),
    ];
    const layout = layoutAgentGraph({ ...model, lines }, 'phone');
    const discs = placed(layout).filter(({ part }) => part.tag === 'circle');
    const ids = [...model.leads, ...model.agents, ...model.context].map((node) => node.id);
    const drawn = placed(layout).filter(({ part }) => part.classes.includes('ln'));
    expect(drawn).toHaveLength(lines.length);
    drawn.forEach(({ part }, index) => {
      const d = String(part.attrs['d']);
      const at = [...d.matchAll(/-?[\d.]+/g)].map((match) => Number(match[0]));
      const curve = at.length === 8 ? at : [at[0], at[1], at[0], at[1], at[2], at[3], at[2], at[3]];
      const { from, to } = lines[index]!;
      discs.forEach(({ part: disc }, place) => {
        if (ids[place] === from || ids[place] === to) return;
        const [cx, cy, r] = ['cx', 'cy', 'r'].map((name) => Number(disc.attrs[name]));
        for (let t = 0; t <= 1; t += 0.02) {
          const mix = (axis: number) =>
            (1 - t) ** 3 * curve[axis]! +
            3 * (1 - t) ** 2 * t * curve[axis + 2]! +
            3 * (1 - t) * t ** 2 * curve[axis + 4]! +
            t ** 3 * curve[axis + 6]!;
          const away = Math.hypot(mix(0) - cx!, mix(1) - cy!);
          expect(away, `${from} to ${to} at ${ids[place]}`).toBeGreaterThan(r!);
        }
      });
    });
  });

  it('on phones, sets the names of a real build at 14 px or more on a 390 px screen', () => {
    const layout = layoutAgentGraph(agentModel(3), 'phone');
    const [width] = layout.viewBox;
    for (const { part } of placed(layout).filter((item) => item.part.tag === 'text')) {
      expect((Number(part.attrs['font-size']) * 350) / width).toBeGreaterThanOrEqual(14);
    }
  });

  it('carries each node count as a drawn number, and its marker id has the prefix', () => {
    const result = layoutAgentGraph(agentModel(2), 'phone', 'wk');
    const counts = placed(result).filter(({ part }) => part.num !== undefined);
    expect(counts.map(({ part }) => part.text)).toEqual(['1', '2', '3', '3', '3', '3']);
    const defs = result.parts[0];
    expect(defs?.tag).toBe('defs');
    expect(defs?.children?.[0]?.attrs['id']).toBe('wk-phone-arrow');
  });

  it('writes no style attribute and integer coordinates', () => {
    for (const { part } of placed(layoutAgentGraph(agentModel(15), 'wide'))) {
      expect(part.attrs['style']).toBeUndefined();
      for (const name of ['x', 'y', 'x1', 'y1', 'x2', 'y2', 'width', 'height']) {
        const value = part.attrs[name];
        if (value !== undefined) expect(Number.isInteger(value), `${part.tag} ${name}`).toBe(true);
      }
    }
  });
});
