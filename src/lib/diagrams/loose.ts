/**
 * The loose thread beside the principles (work scene design): it curls once
 * at each topic and its end hangs free. Pure: the topics' places in, a path out.
 */

export interface Loose {
  width: number;
  d: string;
  /** The line's whole length. */
  total: number;
  /** How much of the line is out when its end hangs `down` pixels from the top. */
  outAt: (down: number) => number;
}

type Spot = [number, number];

const LAST_DROP = 90;
const GLIDE_SECONDS = 0.28;
const SMOOTHING = 9;
/** A curl is drawn over this much scrolling above and below it, not all at once. */
const SPREAD = { narrow: 90, wide: 130 };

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
  const line = smooth(spots);
  return {
    width: narrow ? 36 : 210,
    d: pathOf(line),
    ...pace(line, Math.ceil(height), narrow ? SPREAD.narrow : SPREAD.wide),
  };
}

/** The length of line above each pixel row, evened out so that a curl takes its time. */
function pace(line: readonly Spot[], rows: number, spread: number): Pick<Loose, 'total' | 'outAt'> {
  const above: number[] = [];
  let total = 0;
  line.forEach((spot, index) => {
    const before = line[index - 1] ?? spot;
    total += Math.hypot(spot[0] - before[0], spot[1] - before[1]);
    while (above.length < rows && above.length < spot[1]) above.push(total);
  });
  while (above.length <= rows) above.push(total);
  above[0] = 0;
  const sums = [0];
  above.forEach((length, row) => sums.push(sums[row]! + length));
  let most = 0;
  const even = above.map((_, row) => {
    const near = Math.min(spread, row, rows - row);
    most = Math.max(most, (sums[row + near + 1]! - sums[row - near]!) / (2 * near + 1));
    return most;
  });
  return {
    total,
    outAt: (down) => even[Math.round(Math.min(rows, Math.max(0, down)))]!,
  };
}

/**
 * Where on the screen the line's end hangs: the middle on a phone, so it is
 * drawn where the reader looks. Near the foot of the page it sinks to the
 * bottom, or the last part could never be drawn.
 */
export function endOnScreen(screen: number, room: number, narrow: boolean): number {
  const place = screen * (narrow ? 0.5 : 0.65);
  return Math.max(place, screen - Math.max(0, room));
}

/** One frame of the line gliding from `from` to `to` pixels; it lands exactly. */
export function glide(from: number, to: number, seconds: number): number {
  const next = to + (from - to) * Math.exp(-seconds / GLIDE_SECONDS);
  return Math.abs(to - next) < 0.5 ? to : next;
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
