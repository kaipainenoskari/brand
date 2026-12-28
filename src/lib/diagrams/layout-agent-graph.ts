import { fitFont } from './geometry.ts';
import { fitLabel } from './labels.ts';
import type { AgentGraphModel, Breakpoint, DiagramLayout, GraphNode, Part } from './types.ts';
import { VIEWBOX } from './viewbox.ts';

/**
 * The agent graph's layout (u6 FR2.8, BR3.4, NFR1.8, NFR4.3): the leads on
 * top, the agents in rows of eight (on phones in columns of ten), and the
 * context nodes below. Every line carries its verb and the figure's shared
 * arrow marker. A node's count carries its drawn number. Integer
 * coordinates; pure.
 */

const MARGIN = 10;
const GAP = 8;
const NODE_H = 34;
const WIDE_ROW = 8;
const PHONE_COLUMN = 10;
const VERB_FONT = 8;

export interface NodeBox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** `count` equal boxes in a row centred in `[left, left + width]`, no wider than `max`. */
function row(
  ids: readonly string[],
  left: number,
  width: number,
  y: number,
  max: number,
): NodeBox[] {
  if (ids.length === 0) return [];
  const w = Math.floor(Math.min(max, (width - GAP * (ids.length - 1)) / ids.length));
  const start = left + Math.floor((width - (w * ids.length + GAP * (ids.length - 1))) / 2);
  return ids.map((id, at) => ({ id, x: start + at * (w + GAP), y, w, h: NODE_H }));
}

function chunks<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let at = 0; at < items.length; at += size) out.push(items.slice(at, at + size));
  return out;
}

function wideBoxes(model: AgentGraphModel, width: number, height: number): NodeBox[] {
  const inner = width - 2 * MARGIN;
  const ids = (nodes: readonly GraphNode[]) => nodes.map((node) => node.id);
  const agentRows = chunks(ids(model.agents), WIDE_ROW);
  const agentTop = Math.floor(height / 2) - Math.floor((agentRows.length * (NODE_H + GAP)) / 2);
  return [
    ...row(ids(model.leads), MARGIN, inner, MARGIN, 200),
    ...agentRows.flatMap((ids, at) => row(ids, MARGIN, inner, agentTop + at * (NODE_H + GAP), 180)),
    ...row(ids(model.context), MARGIN, inner, height - MARGIN - NODE_H, 200),
  ];
}

function phoneBoxes(model: AgentGraphModel, width: number, height: number): NodeBox[] {
  const inner = width - 2 * MARGIN;
  const columns = chunks(model.agents, PHONE_COLUMN);
  const columnW =
    columns.length === 0
      ? inner
      : Math.floor((inner - GAP * (columns.length - 1)) / columns.length);
  const agentTop = MARGIN + 2 * (NODE_H + GAP) + 20;
  const agents = columns.flatMap((column, c) =>
    column.map((node, at) => ({
      id: node.id,
      x: MARGIN + c * (columnW + GAP),
      y: agentTop + at * (NODE_H + GAP),
      w: columnW,
      h: NODE_H,
    })),
  );
  const contextRows = chunks(model.context, 2);
  const contextTop = height - MARGIN - contextRows.length * (NODE_H + GAP) + GAP;
  return [
    ...chunks(model.leads, 2).flatMap((pair, at) =>
      row(
        pair.map((node) => node.id),
        MARGIN,
        inner,
        MARGIN + at * (NODE_H + GAP),
        200,
      ),
    ),
    ...agents,
    ...contextRows.flatMap((pair, at) =>
      row(
        pair.map((node) => node.id),
        MARGIN,
        inner,
        contextTop + at * (NODE_H + GAP),
        200,
      ),
    ),
  ];
}

function nodePart(node: GraphNode, box: NodeBox, font: number, cuts: string[]): Part {
  const fitted = fitLabel(node.label);
  if (fitted.cut) cuts.push(node.label);
  const children: Part[] = [
    {
      tag: 'rect',
      attrs: { x: box.x, y: box.y, width: box.w, height: box.h, rx: 3 },
      classes: ['nd', node.kind === 'lead' ? 'au' : node.kind === 'agent' ? 'on' : 'gy'],
    },
    {
      tag: 'text',
      attrs: {
        x: box.x + Math.floor(box.w / 2),
        y: box.y + font + 3,
        'font-size': font,
        'text-anchor': 'middle',
      },
      classes: ['lb'],
      text: fitted.text,
    },
  ];
  if (node.num !== undefined) {
    children.push({
      tag: 'text',
      attrs: {
        x: box.x + Math.floor(box.w / 2),
        y: box.y + box.h - 4,
        'font-size': font,
        'text-anchor': 'middle',
      },
      classes: ['ct'],
      num: { key: node.num.key, value: node.num.value },
      text: String(node.num.value),
    });
  }
  return { tag: 'g', attrs: {}, classes: [], children };
}

/** The text box of a node's label, for the overlap test. */
export function labelBoxes(layout: DiagramLayout): NodeBox[] {
  return layout.parts
    .filter((part) => part.tag === 'g')
    .map((part) => part.children?.[0])
    .filter((rect): rect is Part => rect?.tag === 'rect')
    .map((rect) => ({
      id: '',
      x: Number(rect.attrs['x']),
      y: Number(rect.attrs['y']),
      w: Number(rect.attrs['width']),
      h: Number(rect.attrs['height']),
    }));
}

export function layoutAgentGraph(
  model: AgentGraphModel,
  bp: Breakpoint,
  prefix = 'ag',
): DiagramLayout {
  const [width, height] = VIEWBOX.agentGraph[bp];
  const boxes = bp === 'wide' ? wideBoxes(model, width, height) : phoneBoxes(model, width, height);
  const byId = new Map(boxes.map((box) => [box.id, box]));
  const narrowest = Math.min(...boxes.map((box) => box.w), 200);
  const font = fitFont(narrowest - 4, 22, 4, 12);
  const arrow = `${prefix}-${bp}-arrow`;
  const cuts: string[] = [];
  const nodes = [...model.leads, ...model.agents, ...model.context];
  const lines: Part[] = [];
  for (const line of model.lines) {
    const from = byId.get(line.from);
    const to = byId.get(line.to);
    if (from === undefined || to === undefined) continue;
    const down = to.y >= from.y;
    const x1 = from.x + Math.floor(from.w / 2);
    const y1 = down ? from.y + from.h : from.y;
    const x2 = to.x + Math.floor(to.w / 2);
    const y2 = down ? to.y : to.y + to.h;
    lines.push({
      tag: 'g',
      attrs: {},
      classes: [],
      children: [
        {
          tag: 'line',
          attrs: { x1, y1, x2, y2, stroke: 'currentColor', 'marker-end': `url(#${arrow})` },
          classes: ['ln', line.verb],
        },
        {
          tag: 'text',
          attrs: {
            x: Math.round((x1 + x2) / 2),
            y: Math.round((y1 + y2) / 2),
            'font-size': VERB_FONT,
            'text-anchor': 'middle',
          },
          classes: ['vb'],
          text: line.verb,
        },
      ],
    });
  }
  const defs: Part = {
    tag: 'defs',
    attrs: {},
    classes: [],
    children: [
      {
        tag: 'marker',
        attrs: {
          id: arrow,
          viewBox: '0 0 10 10',
          refX: 10,
          refY: 5,
          markerWidth: 6,
          markerHeight: 6,
          orient: 'auto',
        },
        classes: [],
        children: [
          { tag: 'path', attrs: { d: 'M0 0L10 5L0 10z', fill: 'currentColor' }, classes: [] },
        ],
      },
    ],
  };
  const drawn = nodes.flatMap((node) => {
    const box = byId.get(node.id);
    return box === undefined ? [] : [nodePart(node, box, font, cuts)];
  });
  return { viewBox: [width, height], parts: [defs, ...lines, ...drawn], cuts };
}
