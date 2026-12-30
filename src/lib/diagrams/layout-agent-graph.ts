import { fitFont } from './geometry.ts';
import { woundPath } from './guide-drawing.ts';
import { fitLabel } from './labels.ts';
import type { AgentGraphModel, Breakpoint, DiagramLayout, GraphNode, Part } from './types.ts';
import { VIEWBOX } from './viewbox.ts';

/**
 * The agent graph's layout (u6 FR2.8, BR3.4, NFR1.8, NFR4.3; reading pages
 * design): agents as balls of thread and shared context as spools, the leads
 * on top, the agents in rows of eight and the context below. On phones the
 * agents stand on the left and the context on the right, and the leads' lines
 * go round the outside, so no line crosses a knot it does not touch. Every line ends in the figure's shared arrow marker; the list after
 * the figure says each line's verb. A knot's count carries its drawn number.
 * Whole-number places; pure.
 */

const MARGIN = 10;
/** The space a line crosses between two rows. */
const MOST_GAP = 58;
const MOST_RADIUS = 34;
/** The room under a ball for its name and its count. */
const WORDS = 38;
const LINE = 17;
const PER_ROW = 8;
const PHONE_ROW = 126;
/** The site's own type is narrower than the 0.6 em the labels are fitted by. */
const NARROW = 1.2;

interface Place {
  node: GraphNode;
  x: number;
  /** The top of the ball. */
  y: number;
}

export interface NodeBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

function chunks<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let at = 0; at < items.length; at += size) out.push(items.slice(at, at + size));
  return out;
}

function nodePart({ node, x, y }: Place, r: number, font: number, cuts: string[]): Part {
  const fitted = fitLabel(node.label);
  if (fitted.cut) cuts.push(node.label);
  const words = (line: number, extra: Pick<Part, 'classes' | 'text' | 'num'>): Part => ({
    tag: 'text',
    attrs: { x, y: y + 2 * r + LINE * line, 'font-size': font, 'text-anchor': 'middle' },
    ...extra,
  });
  const spool = node.kind === 'context';
  const children: Part[] = [
    { tag: 'circle', attrs: { cx: x, cy: y + r, r }, classes: ['dc'] },
    {
      tag: 'path',
      attrs: { d: woundPath(x, y + r, r, spool ? 5 : 7, spool) },
      classes: ['kn', node.kind === 'agent' ? 'on' : spool ? 'gy' : 'au'],
    },
    words(1, { classes: ['lb'], text: fitted.text }),
  ];
  if (node.num !== undefined) {
    const { key, value } = node.num;
    children.push(words(2, { classes: ['ct'], num: { key, value }, text: String(value) }));
  }
  return { tag: 'g', attrs: {}, classes: [], children };
}

/** The ball and words of each node, for the overlap test. */
export function labelBoxes(layout: DiagramLayout): NodeBox[] {
  return layout.parts
    .map((part) => part.children?.[0])
    .filter((disc): disc is Part => disc?.tag === 'circle')
    .map(({ attrs }) => {
      const [x, y, r] = [Number(attrs['cx']), Number(attrs['cy']), Number(attrs['r'])];
      return { x: x - r, y: y - r, w: 2 * r, h: 2 * r + WORDS };
    });
}

/** A line on phones: straight across between the columns, or round the outside from a lead. */
function sideLine(from: Place, to: Place, r: number, width: number, lead: boolean): string {
  const left = to.x < width / 2;
  const [y0, y1] = [from.y + r, to.y + r];
  if (!lead) {
    const way = to.x > from.x ? 1 : -1;
    return `M${from.x + way * (r + 3)} ${y0}L${to.x - way * (r + 4)} ${y1}`;
  }
  const way = left ? -1 : 1;
  const edge = left ? 2 : width - 2;
  return `M${from.x + way * (r + 3)} ${y0}C${edge} ${y0} ${edge} ${y1} ${to.x + way * (r + 4)} ${y1}`;
}

export function layoutAgentGraph(
  model: AgentGraphModel,
  bp: Breakpoint,
  prefix = 'ag',
): DiagramLayout {
  const [width, tallest] = VIEWBOX.agentGraph[bp];
  const phone = bp === 'phone';
  const rows = phone
    ? [model.leads]
    : [model.leads, model.agents, model.context].flatMap((nodes) => chunks(nodes, PER_ROW));
  const deep = phone ? 1 + Math.max(model.agents.length, model.context.length) : rows.length;
  // A small graph on a phone takes no more height than it needs.
  const height = phone ? Math.min(tallest, 2 * MARGIN + deep * PHONE_ROW) : tallest;
  const inner = height - 2 * MARGIN;
  const gap = Math.min(MOST_GAP, Math.floor(inner / deep / 4));
  const room = Math.floor((inner - gap * (deep - 1)) / deep);
  const r = Math.max(3, Math.min(phone ? 28 : MOST_RADIUS, Math.floor((room - WORDS) / 2)));
  const step = deep < 2 ? 0 : (inner - 2 * r - WORDS) / (deep - 1);
  const places = rows.flatMap((row, at) =>
    row.map((node, column): Place => {
      const x = Math.round((width / row.length) * (column + 0.5));
      return { node, x, y: MARGIN + Math.round(step * at) };
    }),
  );
  if (phone) {
    [model.agents, model.context].forEach((nodes, side) => {
      // A shorter column stands in the middle of the longer one's height.
      const first = 1 + (deep - 1 - nodes.length) / 2;
      const x = Math.round(width * (side === 0 ? 0.25 : 0.77));
      nodes.forEach((node, at) => {
        places.push({ node, x, y: MARGIN + Math.round(step * (first + at)) });
      });
    });
  }
  const byId = new Map(places.map((place) => [place.node.id, place]));
  const most = phone ? 2 : Math.max(1, ...rows.map((row) => row.length));
  const font = fitFont((Math.floor(width / most) - 4) * NARROW, 21, 4, phone ? 15 : 17);
  const arrow = `${prefix}-${bp}-arrow`;
  const cuts: string[] = [];
  const lines = model.lines.flatMap((line): Part[] => {
    const from = byId.get(line.from);
    const to = byId.get(line.to);
    if (from === undefined || to === undefined) return [];
    if (phone) {
      const d = sideLine(from, to, r, width, model.leads.includes(from.node));
      return [
        {
          tag: 'path',
          attrs: { d, fill: 'none', stroke: 'currentColor', 'marker-end': `url(#${arrow})` },
          classes: ['ln', line.verb],
        },
      ];
    }
    const down = to.y >= from.y;
    const [top, foot] = [-4, 2 * r + WORDS + 2];
    return [
      {
        tag: 'line',
        attrs: {
          x1: from.x,
          y1: from.y + (down ? foot : top),
          x2: to.x,
          y2: to.y + (down ? top : foot),
          stroke: 'currentColor',
          'marker-end': `url(#${arrow})`,
        },
        classes: ['ln', line.verb],
      },
    ];
  });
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
  const drawn = places.map((place) => nodePart(place, r, font, cuts));
  return { viewBox: [width, height], parts: [defs, ...lines, ...drawn], cuts };
}
