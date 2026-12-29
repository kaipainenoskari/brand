import { looseLine } from '../lib/diagrams/loose.ts';
import { NARROW_WIDTH } from '../lib/diagrams/scene.ts';
import { unitClamp } from '../lib/diagrams/vec.ts';

/**
 * Pulls the loose thread down beside a list as the page scrolls. The
 * words are ordinary text: without this script only the line is missing.
 */
export function startLoose(box: HTMLElement): void {
  const svg = box.querySelector('svg');
  const [ghost, line] = box.querySelectorAll('path');
  if (svg === null || ghost === undefined || line === undefined) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let total = 0;
  const pull = () => {
    const { top, height } = box.getBoundingClientRect();
    const out = calm ? 1 : unitClamp((innerHeight * 0.8 - top) / height);
    line.style.strokeDashoffset = String(total * (1 - out));
  };
  const weave = () => {
    const { top, height } = box.getBoundingClientRect();
    const narrow = innerWidth <= NARROW_WIDTH;
    const starts = [...box.querySelectorAll('[data-curl]')].map(
      (place) => place.getBoundingClientRect().top - top + (narrow ? 22 : 62),
    );
    const { width, d } = looseLine(starts, height, narrow);
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    ghost.setAttribute('d', d);
    line.setAttribute('d', d);
    total = line.getTotalLength();
    line.style.strokeDasharray = String(total);
    pull();
  };
  addEventListener('scroll', pull, { passive: true });
  new ResizeObserver(weave).observe(box);
}
