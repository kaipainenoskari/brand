import { lineUpTo, type Spot } from '../lib/diagrams/loose.ts';
import { drawn, follow, pulledOut } from '../lib/diagrams/pull.ts';

/** Each piece is drawn through this many short steps. */
const STEPS = 60;
/** A frame after a pause counts as no longer than this, in seconds. */
const LONGEST_FRAME = 0.05;

/**
 * Pulls the thread through one loop as the page scrolls. Without this script,
 * and for readers who want less motion, the whole thread is there.
 */
export function startPull(svg: SVGElement): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const pieces = [...svg.querySelectorAll<SVGPathElement>('.pulled')].map((path) => {
    const length = path.getTotalLength();
    const reach = Array.from({ length: STEPS + 1 }, (_, step) => (length * step) / STEPS);
    const spots = reach.map((at): Spot => {
      const { x, y } = path.getPointAtLength(at);
      return [x, y];
    });
    return { path, length, reach, spots };
  });
  const lengths = pieces.map(({ length }) => length);
  const opening = svg.dataset['pull'] === 'guide';
  let out = 0;
  let frame = 0;
  let last = 0;

  const wanted = () => {
    const { top, height } = svg.getBoundingClientRect();
    return pulledOut({
      opening,
      scrolled: scrollY,
      room: document.documentElement.scrollHeight - innerHeight,
      screen: innerHeight,
      top,
      height,
    });
  };
  const show = (share: number) => {
    out = share;
    drawn(lengths, share).forEach((length, index) => {
      const piece = pieces[index];
      if (piece === undefined) return;
      piece.path.setAttribute('d', lineUpTo(piece.spots, piece.reach, length));
      // A round end would show as a dot before the piece starts.
      piece.path.style.visibility = length > 0 ? 'visible' : 'hidden';
    });
  };
  const step = (now: number) => {
    frame = 0;
    const to = wanted();
    show(follow(out, to, Math.min(LONGEST_FRAME, Math.max(0, now - last) / 1000)));
    last = now;
    if (out !== to) frame = requestAnimationFrame(step);
  };
  const pull = () => {
    if (frame !== 0) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };
  addEventListener('scroll', pull, { passive: true });
  addEventListener('resize', pull);
  // On paper the whole thread is out.
  addEventListener('beforeprint', () => show(1));
  addEventListener('afterprint', pull);
  show(wanted());
}
