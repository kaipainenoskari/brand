import { drawn, pulledOut } from '../lib/diagrams/pull.ts';

/**
 * Pulls the thread through one loop as the page scrolls. Without this script,
 * and for readers who want less motion, the whole thread is there.
 */
export function startPull(svg: SVGElement): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const pieces = [...svg.querySelectorAll<SVGPathElement>('.pulled')];
  const lengths = pieces.map((piece) => piece.getTotalLength());
  pieces.forEach((piece, index) => {
    piece.style.strokeDasharray = `${lengths[index]} ${lengths[index]}`;
  });
  const opening = svg.dataset['pull'] === 'guide';
  const pull = () => {
    const { top, height } = svg.getBoundingClientRect();
    const out = pulledOut({
      opening,
      scrolled: scrollY,
      room: document.documentElement.scrollHeight - innerHeight,
      screen: innerHeight,
      top,
      height,
    });
    drawn(lengths, out).forEach((length, index) => {
      const piece = pieces[index];
      if (piece === undefined) return;
      piece.style.strokeDashoffset = String((lengths[index] ?? 0) - length);
      // A round end would show as a dot before the piece starts.
      piece.style.visibility = length > 0 ? 'visible' : 'hidden';
    });
  };
  addEventListener('scroll', pull, { passive: true });
  addEventListener('resize', pull);
  pull();
}
