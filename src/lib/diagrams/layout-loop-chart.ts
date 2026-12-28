import { fitFont, oneDecimal } from './geometry.ts';
import { fitLabel } from './labels.ts';
import type { Breakpoint, ChartModel, DiagramLayout, Part } from './types.ts';
import { VIEWBOX } from './viewbox.ts';

/**
 * The loop chart's layout (u6 FR4.4, BR3.3, NFR1.8, NFR1.13): three running
 * series as relative paths with one decimal and their own dash patterns,
 * end labels carrying the last values, phase bands over every step, and in
 * the compact size the worked step's marker. Pure.
 */

const DASH: Record<string, string | undefined> = {
  decisions: undefined,
  raised: '6 3',
  settled: '2 2',
};

interface Plot {
  left: number;
  top: number;
  width: number;
  height: number;
  max: number;
  steps: number;
}

function plot(model: ChartModel, size: 'full' | 'compact', bp: Breakpoint): Plot {
  const [width, height] = VIEWBOX[size === 'full' ? 'chartFull' : 'chartCompact'][bp];
  const right = bp === 'wide' ? 60 : 40;
  const max = Math.max(1, ...model.series.flatMap((series) => series.values));
  return {
    left: 10,
    top: 24,
    width: width - 10 - right,
    height: height - 24 - (size === 'compact' ? 22 : 10),
    max,
    steps: Math.max(1, model.steps),
  };
}

/** The x of step `index`: steps sit at the middle of equal slots. */
function xAt(area: Plot, index: number): number {
  return oneDecimal(area.left + ((index + 0.5) * area.width) / area.steps);
}

function yAt(area: Plot, value: number): number {
  return oneDecimal(area.top + area.height - (value * area.height) / area.max);
}

/** `M x y` then one relative `l dx dy` per further point, every number at one decimal. */
function seriesPath(area: Plot, values: readonly number[]): string {
  const points = values.map((value, index) => [xAt(area, index), yAt(area, value)] as const);
  const first = points[0];
  if (first === undefined) return '';
  const steps = points.slice(1).map((point, at) => {
    const previous = points[at] ?? first;
    return `l${oneDecimal(point[0] - previous[0])} ${oneDecimal(point[1] - previous[1])}`;
  });
  return `M${first[0]} ${first[1]}${steps.join('')}`;
}

function bandParts(model: ChartModel, area: Plot, font: number, cuts: string[]): Part[] {
  const slot = area.width / area.steps;
  return model.bands.map((band, at) => {
    const x = oneDecimal(area.left + band.first * slot);
    const w = oneDecimal((band.last - band.first + 1) * slot);
    const room = Math.max(1, Math.floor(w / (0.6 * font)));
    const fitted = fitLabel(band.name, Math.min(22, room));
    if (fitted.cut) cuts.push(band.name);
    return {
      tag: 'g',
      attrs: {},
      classes: [],
      children: [
        {
          tag: 'rect',
          attrs: { x, y: area.top, width: w, height: area.height },
          classes: ['bd', `bd${at % 2}`],
        },
        {
          tag: 'text',
          attrs: { x: oneDecimal(x + 2), y: area.top - 6, 'font-size': font },
          classes: ['lb'],
          text: fitted.text,
        },
      ],
    };
  });
}

export function layoutLoopChart(
  model: ChartModel,
  size: 'full' | 'compact',
  bp: Breakpoint,
): DiagramLayout {
  const [width, height] = VIEWBOX[size === 'full' ? 'chartFull' : 'chartCompact'][bp];
  const area = plot(model, size, bp);
  const font = bp === 'wide' ? 11 : 9;
  const cuts: string[] = [];
  const parts: Part[] = [...bandParts(model, area, font, cuts)];
  for (const series of model.series) {
    if (series.values.length === 0) continue;
    const dash = DASH[series.name];
    parts.push({
      tag: 'path',
      attrs: {
        d: seriesPath(area, series.values),
        fill: 'none',
        stroke: 'currentColor',
        ...(dash === undefined ? {} : { 'stroke-dasharray': dash }),
      },
      classes: ['sr', series.name],
    });
    if (series.end !== undefined) {
      const last = series.values.length - 1;
      parts.push({
        tag: 'text',
        attrs: {
          x: oneDecimal(xAt(area, last) + 4),
          y: oneDecimal(yAt(area, series.values[last] ?? 0) + 4),
          'font-size': font,
        },
        classes: ['ct', series.name],
        num: { key: series.end.key, value: series.end.value },
        text: String(series.end.value),
      });
    }
  }
  if (size === 'compact' && model.marker !== undefined) {
    const x = xAt(area, model.marker.index);
    const fitted = fitLabel(model.marker.label);
    if (fitted.cut) cuts.push(model.marker.label);
    const markFont = fitFont(width - 20, Array.from(fitted.text).length, 6, font);
    const anchor = x < width / 3 ? 'start' : x > (2 * width) / 3 ? 'end' : 'middle';
    parts.push(
      {
        tag: 'line',
        attrs: { x1: x, y1: area.top, x2: x, y2: area.top + area.height, stroke: 'currentColor' },
        classes: ['mk', 'au'],
      },
      {
        tag: 'text',
        attrs: { x, y: height - 6, 'font-size': markFont, 'text-anchor': anchor },
        classes: ['lb'],
        text: fitted.text,
      },
    );
  }
  return { viewBox: [width, height], parts, cuts };
}
