import { onCircle } from './geometry.ts';
import type { DiagramLayout, Part } from './types.ts';
import { VIEWBOX } from './viewbox.ts';

/**
 * The general diagrams on Home's method cards (u6 Q3 A, BR4.2): the agent
 * graph and the loop as shapes without words, since the card says the same.
 * No part carries a number or an id, so both can share a page. Pure.
 */

export type GeneralVariant = 'agent-graph' | 'loop';

const [WIDTH, HEIGHT] = VIEWBOX.general;
const NODE = { w: 75, h: 15 };
/** Each row's top and its nodes' classes. */
const ROWS = [
  { y: 5, kinds: ['au'] },
  { y: 73, kinds: ['on', 'on', 'on'] },
  { y: 140, kinds: ['gy'] },
];

function agentGraph(): Part[] {
  const rows = ROWS.map(({ y, kinds }) =>
    kinds.map((kind, at) => ({ kind, y, x: Math.round((WIDTH / kinds.length) * (at + 0.5)) })),
  );
  const [lead, , record] = rows.map((row) => row[0]);
  const agents = rows[1] ?? [];
  if (lead === undefined || record === undefined) return [];
  const between = [
    ...agents.map((agent) => [lead, agent] as const),
    [lead, record] as const,
    ...agents.map((agent) => [agent, record] as const),
  ];
  return [
    ...between.map(([from, to]): Part => ({
      tag: 'line',
      attrs: { x1: from.x, y1: from.y + NODE.h, x2: to.x, y2: to.y, stroke: 'currentColor' },
      classes: ['ln'],
    })),
    ...rows.flat().map(({ kind, x, y }): Part => ({
      tag: 'rect',
      attrs: { x: x - Math.round(NODE.w / 2), y, width: NODE.w, height: NODE.h, rx: 3 },
      classes: ['nd', kind],
    })),
  ];
}

function loop(): Part[] {
  const r = 48;
  const reach = 35;
  const arcs = ['on', 'pr', 'fx'].map((kind, at): Part => {
    const from = at * 120 + 6;
    const [x0, y0] = onCircle(r, from);
    const [x1, y1] = onCircle(r, from + 108);
    return {
      tag: 'path',
      attrs: {
        d: `M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}`,
        fill: 'none',
        stroke: 'currentColor',
      },
      classes: ['ar', kind],
    };
  });
  const end = (x1: number, x2: number, kind: string): Part => ({
    tag: 'line',
    attrs: { x1, y1: 0, x2, y2: 0, stroke: 'currentColor' },
    classes: ['ex', kind],
  });
  return [
    {
      tag: 'g',
      attrs: { transform: `translate(${WIDTH / 2} ${HEIGHT / 2})` },
      classes: [],
      children: [...arcs, end(-r - reach, -r, 'gy'), end(r, r + reach, 'au')],
    },
  ];
}

export function layoutGeneral(variant: GeneralVariant): DiagramLayout {
  return {
    viewBox: VIEWBOX.general,
    parts: variant === 'agent-graph' ? agentGraph() : loop(),
    cuts: [],
  };
}
