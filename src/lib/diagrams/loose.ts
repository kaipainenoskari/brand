/**
 * The loose thread beside the principles (work scene design): it curls once
 * at each topic and its end hangs free. Pure: the topics' places in, a path out.
 */

export interface Loose {
  width: number;
  d: string;
}

type Spot = [number, number];

const LAST_DROP = 90;
const SMOOTHING = 9;

/** `tops` are where the curls start, in pixels from the top; `height` is the whole length. */
export function looseLine(tops: readonly number[], height: number, narrow: boolean): Loose {
  const [middle, radius, sway, tail] = narrow ? [27, 13, 2, 8] : [150, 62, 7, 120];
  const spots: Spot[] = [];
  let y = 0;
  const x = () => middle + Math.sin(y / 70) * sway;
  const down = (to: number) => {
    for (; y < to; y += 6) spots.push([x(), y]);
  };
  tops.forEach((top, index) => {
    down(top - radius);
    const [startX, startY] = [x(), y];
    const turns = index === tops.length - 1 ? 1 : 2;
    for (let k = 0; k <= 60 * turns; k += 1) {
      const angle = (k / 60) * 2 * Math.PI;
      const size = radius * (1 - 0.18 * Math.floor(k / 60));
      spots.push([
        startX - size * (1 - Math.cos(angle)) * 0.72,
        startY + size * Math.sin(angle) * 0.9 + (k / 60) * radius * 0.5,
      ]);
    }
    y = startY + turns * radius * 0.5;
  });
  down(height - LAST_DROP);
  for (let k = 0; k <= 40; k += 1) {
    const t = k / 40;
    spots.push([x() + t * t * tail, y + Math.sin(t * 2.3) * 62]);
  }
  return { width: narrow ? 36 : 210, d: pathOf(smooth(spots)) };
}

function smooth(spots: Spot[]): Spot[] {
  let current = spots;
  for (let round = 0; round < SMOOTHING; round += 1) {
    const from = current;
    current = from.map((spot, index): Spot => {
      const [before, after] = [from[index - 1], from[index + 1]];
      return before === undefined || after === undefined
        ? spot
        : [(before[0] + spot[0] * 2 + after[0]) / 4, (before[1] + spot[1] * 2 + after[1]) / 4];
    });
  }
  return current;
}

const pathOf = (spots: readonly Spot[]): string =>
  `M${spots.map((spot) => spot.map((value) => value.toFixed(1)).join()).join('L')}`;
