import type { DiagramLayout, Part } from '../../src/lib/diagrams/types.ts';

/**
 * Walkers over laid-out parts for the U6 layout tests: every part with its
 * group offset, the absolute points a part touches, and the box a text part
 * takes at 0.6 em a character.
 */

export interface Placed {
  part: Part;
  dx: number;
  dy: number;
  /** True when the part sits inside a translated group. */
  inGroup: boolean;
}

function translate(part: Part): [number, number] {
  const transform = part.attrs['transform'];
  const match =
    typeof transform === 'string' ? /translate\((-?\d+) (-?\d+)\)/.exec(transform) : null;
  return match === null ? [0, 0] : [Number(match[1]), Number(match[2])];
}

export function placed(layout: DiagramLayout): Placed[] {
  const out: Placed[] = [];
  const walk = (parts: readonly Part[], dx: number, dy: number, inGroup: boolean) => {
    for (const part of parts) {
      out.push({ part, dx, dy, inGroup });
      if (part.children !== undefined) {
        if (part.tag === 'defs') continue;
        const [tx, ty] = translate(part);
        walk(part.children, dx + tx, dy + ty, inGroup || tx !== 0 || ty !== 0);
      }
    }
  };
  walk(layout.parts, 0, 0, false);
  return out;
}

const num = (part: Part, name: string) => Number(part.attrs[name] ?? 0);

/** The box a part takes, in viewBox units, or undefined for groups, defs and paths. */
export function box(item: Placed): { x0: number; y0: number; x1: number; y1: number } | undefined {
  const { part, dx, dy } = item;
  switch (part.tag) {
    case 'circle': {
      const r = num(part, 'r');
      const cx = num(part, 'cx') + dx;
      const cy = num(part, 'cy') + dy;
      return { x0: cx - r, y0: cy - r, x1: cx + r, y1: cy + r };
    }
    case 'rect':
    case 'use': {
      const x = num(part, 'x') + dx;
      const y = num(part, 'y') + dy;
      return { x0: x, y0: y, x1: x + num(part, 'width'), y1: y + num(part, 'height') };
    }
    case 'line':
      return {
        x0: Math.min(num(part, 'x1'), num(part, 'x2')) + dx,
        y0: Math.min(num(part, 'y1'), num(part, 'y2')) + dy,
        x1: Math.max(num(part, 'x1'), num(part, 'x2')) + dx,
        y1: Math.max(num(part, 'y1'), num(part, 'y2')) + dy,
      };
    case 'text': {
      const font = num(part, 'font-size');
      const width = Array.from(part.text ?? '').length * 0.6 * font;
      const anchor = part.attrs['text-anchor'];
      const x = num(part, 'x') + dx;
      const x0 = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
      const y = num(part, 'y') + dy;
      return { x0, y0: y - font, x1: x0 + width, y1: y };
    }
    default:
      return undefined;
  }
}

/** Every part not inside `[0, width] × [0, height]`, as a short description. */
export function outside(layout: DiagramLayout): string[] {
  const [width, height] = layout.viewBox;
  return placed(layout).flatMap((item) => {
    const b = box(item);
    if (b === undefined) return [];
    const ok = b.x0 >= -0.5 && b.y0 >= -0.5 && b.x1 <= width + 0.5 && b.y1 <= height + 0.5;
    return ok ? [] : [`${item.part.tag} ${JSON.stringify(b)}`];
  });
}

/** Every number in a part's attributes, path data included. */
export function numbers(part: Part): number[] {
  return Object.entries(part.attrs).flatMap(([name, value]) => {
    if (typeof value === 'number') return [value];
    if (name === 'd' || name === 'transform' || name === 'viewBox' || name === 'stroke-dasharray') {
      return [...value.matchAll(/-?\d+(?:\.\d+)?/g)].map((match) => Number(match[0]));
    }
    return [];
  });
}

/** The parts with no `data-*`-only fields: tag and classes, in order, for the wide/phone comparison. */
export function shape(layout: DiagramLayout): string[] {
  return placed(layout).map(({ part }) => `${part.tag}.${part.classes.join('.')}`);
}
