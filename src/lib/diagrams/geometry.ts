/**
 * Small number helpers the layouts share (u6 performance-design technique 4):
 * integer coordinates everywhere, and one decimal for the chart's paths.
 * Pure.
 */

/** A number rounded to one decimal, written without a trailing `.0`. */
export function oneDecimal(value: number): number {
  const rounded = Math.round(value * 10) / 10;
  return rounded === 0 ? 0 : rounded;
}

/** A point on a circle of radius `r` about the origin, `degrees` clockwise from the top, in integers. */
export function onCircle(r: number, degrees: number): [number, number] {
  const radians = ((degrees - 90) * Math.PI) / 180;
  return [Math.round(r * Math.cos(radians)), Math.round(r * Math.sin(radians))];
}

/** The font size that fits `chars` monospace characters in `width` units, within `[min, max]`. */
export function fitFont(width: number, chars: number, min: number, max: number): number {
  const fitted = Math.floor(width / (0.6 * Math.max(1, chars)));
  return Math.max(min, Math.min(max, fitted));
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
