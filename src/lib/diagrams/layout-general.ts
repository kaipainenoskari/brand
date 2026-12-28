import { onCircle } from './geometry.ts';
import { GENERAL_AGENT_GRAPH, GENERAL_LOOP } from './general.ts';
import type { DiagramLayout, Part } from './types.ts';
import { VIEWBOX } from './viewbox.ts';

/**
 * The general diagrams' layout (u6 Q3 A, BR4.1, BR4.2): the agent graph and
 * the loop with role names only, at guide, card and thumbnail size. Words
 * are drawn at guide size only; card and thumbnail are the same shapes
 * without text. No part carries a number, and no part has an id, so any
 * number of these can share a page. Pure.
 */

export type GeneralVariant = 'agent-graph' | 'loop';
export type GeneralSize = 'guide' | 'card' | 'thumbnail';

const KINDS = ['au', 'on', 'on', 'on', 'gy'] as const;

function scaled(size: GeneralSize): { width: number; height: number; k: number } {
  const [width, height] = VIEWBOX.general[size];
  return { width, height, k: width / VIEWBOX.general.guide[0] };
}

function text(x: number, y: number, font: number, words: string): Part {
  return {
    tag: 'text',
    attrs: { x, y, 'font-size': font, 'text-anchor': 'middle' },
    classes: ['lb'],
    text: words,
  };
}

function agentGraph(size: GeneralSize): Part[] {
  const { width, height, k } = scaled(size);
  const words = size === 'guide';
  const nodeW = Math.round(150 * k);
  const nodeH = Math.max(6, Math.round(30 * k));
  const font = 12;
  const rows = [
    { y: Math.round(10 * k), names: [GENERAL_AGENT_GRAPH.lead] },
    { y: Math.round(height / 2 - nodeH / 2), names: [...GENERAL_AGENT_GRAPH.agents] },
    { y: height - Math.round(10 * k) - nodeH, names: [GENERAL_AGENT_GRAPH.record] },
  ];
  const centre = new Map<string, { x: number; y: number }>();
  const nodes: Part[] = [];
  let at = 0;
  for (const row of rows) {
    const gap = Math.round(width / row.names.length);
    row.names.forEach((name, column) => {
      const cx = Math.round(gap * (column + 0.5));
      centre.set(name, { x: cx, y: row.y });
      nodes.push({
        tag: 'rect',
        attrs: { x: cx - Math.round(nodeW / 2), y: row.y, width: nodeW, height: nodeH, rx: 3 },
        classes: ['nd', KINDS[at] ?? 'on'],
      });
      if (words) nodes.push(text(cx, row.y + Math.round(nodeH / 2) + 4, font, name));
      at += 1;
    });
  }
  const lines: Part[] = [];
  for (const line of GENERAL_AGENT_GRAPH.lines) {
    const from = centre.get(line.from);
    const to = centre.get(line.to);
    if (from === undefined || to === undefined) continue;
    const y1 = from.y + nodeH;
    lines.push({
      tag: 'line',
      attrs: { x1: from.x, y1, x2: to.x, y2: to.y, stroke: 'currentColor' },
      classes: ['ln', line.verb],
    });
    if (words && line.verb !== 'reads') {
      lines.push({
        ...text(
          Math.round((from.x * 2 + to.x) / 3),
          Math.round((y1 * 2 + to.y) / 3),
          10,
          line.verb,
        ),
        classes: ['vb'],
      });
    }
  }
  if (words) {
    // One shared "reads" label beside the agents' lines to the record.
    const record = centre.get(GENERAL_AGENT_GRAPH.record);
    if (record !== undefined) {
      lines.push({ ...text(record.x + nodeW, record.y - 6, 10, 'reads'), classes: ['vb'] });
    }
  }
  return [...lines, ...nodes];
}

function arc(r: number, from: number, to: number): string {
  const [x0, y0] = onCircle(r, from);
  const [x1, y1] = onCircle(r, to);
  return `M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}`;
}

function loop(size: GeneralSize): Part[] {
  const { width, height, k } = scaled(size);
  const words = size === 'guide';
  const r = Math.round(Math.min(width, height) * 0.3);
  const cx = Math.round(width / 2);
  const cy = Math.round(height / 2);
  const classes = ['on', 'pr', 'fx'] as const;
  const ring: Part[] = GENERAL_LOOP.parts.flatMap((name, at) => {
    const from = at * 120 + 6;
    const to = from + 108;
    const parts: Part[] = [
      {
        tag: 'path',
        attrs: { d: arc(r, from, to), fill: 'none', stroke: 'currentColor' },
        classes: ['ar', classes[at] ?? 'on'],
      },
    ];
    if (words) {
      const [lx, ly] = onCircle(r + 22, from + 54);
      parts.push(text(lx, ly + 4, 12, name));
    }
    return parts;
  });
  const reach = Math.round(70 * k);
  const entry: Part = {
    tag: 'line',
    attrs: { x1: -r - reach, y1: 0, x2: -r, y2: 0, stroke: 'currentColor' },
    classes: ['ex', 'gy'],
  };
  const exit: Part = {
    tag: 'line',
    attrs: { x1: r, y1: 0, x2: r + reach, y2: 0, stroke: 'currentColor' },
    classes: ['ex', 'au'],
  };
  const children: Part[] = [...ring, entry, exit];
  if (words) {
    children.push(
      text(-r - Math.round(reach / 2), -8, 11, GENERAL_LOOP.entry),
      text(r + Math.round(reach / 2), 18, 11, GENERAL_LOOP.exit),
    );
  }
  return [{ tag: 'g', attrs: { transform: `translate(${cx} ${cy})` }, classes: [], children }];
}

export function layoutGeneral(variant: GeneralVariant, size: GeneralSize): DiagramLayout {
  const [width, height] = VIEWBOX.general[size];
  return {
    viewBox: [width, height],
    parts: variant === 'agent-graph' ? agentGraph(size) : loop(size),
    cuts: [],
  };
}
