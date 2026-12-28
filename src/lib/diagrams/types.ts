/**
 * The diagram library's shared shapes (u6 logical-components "Pure library").
 * The library holds no names of its own beyond these types: a drawn number
 * enters as `DrawnNumber`, which every `ShownNumber` already satisfies
 * (placement rule 1).
 */

/** A number drawn in a diagram: the key of its ShownNumber and its value. */
export interface DrawnNumber {
  key: string;
  value: number;
}

export type Breakpoint = 'wide' | 'phone';

/** One positioned SVG element. Coordinates are local to its parent group. */
export interface Part {
  tag: string;
  attrs: Readonly<Record<string, string | number>>;
  classes: string[];
  /** A drawn number: written as `data-key` and `data-value` in the wide SVG. */
  num?: DrawnNumber;
  text?: string;
  /** A group's parts. */
  children?: Part[];
}

export interface DiagramLayout {
  viewBox: readonly [number, number];
  parts: Part[];
  /** The full text of every label that was cut (BR1.6), for one warning each. */
  cuts: string[];
}

/** A node of the agent graph. */
export interface GraphNode {
  id: string;
  label: string;
  kind: 'lead' | 'agent' | 'context';
  num?: DrawnNumber;
}

export interface GraphLine {
  from: string;
  verb: 'directs' | 'writes' | 'reads';
  to: string;
}

/** The agent graph (FR2.8, BR3.4): leads on top, agents in a row, context below. */
export interface AgentGraphModel {
  leads: GraphNode[];
  agents: GraphNode[];
  context: GraphNode[];
  lines: GraphLine[];
}

/** One phase band: its name and first and last step index, inclusive. */
export interface PhaseBand {
  name: string;
  first: number;
  last: number;
}

export interface ChartSeries {
  /** A fixed short name, also the series' class. */
  name: 'decisions' | 'raised' | 'settled';
  values: number[];
  /** The last value, as drawn number; undefined when it did not resolve. */
  end?: DrawnNumber;
}

/** The loop chart (FR4.4, BR3.3): three running series over the steps. */
export interface ChartModel {
  steps: number;
  series: ChartSeries[];
  bands: PhaseBand[];
  /** The compact chart's worked step. */
  marker?: { index: number; label: string };
}
