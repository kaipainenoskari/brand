import { endOnScreen, glide, looseLine, type Loose } from '../lib/diagrams/loose.ts';
import { NARROW_WIDTH } from '../lib/diagrams/scene.ts';

/** A frame after a pause counts as no longer than this, in seconds. */
const LONGEST_FRAME = 0.05;
/** Line this far off the screen is drawn at once: nobody sees it happen. */
const UNSEEN = 140;

/**
 * Pulls the loose thread down beside a list as the page scrolls. The
 * words are ordinary text: without this script only the line is missing.
 */
export function startLoose(box: HTMLElement): void {
  const svg = box.querySelector('svg');
  const ghost = svg?.querySelector('path');
  const group = svg?.querySelector('g');
  if (!svg || !ghost || !group) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const page = document.documentElement;
  const isNarrow = () => innerWidth <= NARROW_WIDTH;
  let loose: Loose | null = null;
  let paths: SVGPathElement[] = [];
  /** How far each piece is drawn now. */
  let drawn: number[] = [];
  let out = 0;
  let frame = 0;
  let last = 0;

  /** How much of the line should be out for where the page is now. */
  const wanted = ({ total, outAt }: Loose, top: number): number => {
    if (calm) return total;
    const room = page.scrollHeight - page.clientHeight - scrollY;
    return outAt(endOnScreen(page.clientHeight, room, isNarrow()) - top);
  };
  const show = (length: number, { pieces }: Loose) => {
    out = length;
    pieces.forEach(({ from, to, upTo }, index) => {
      const path = paths[index];
      const reach = Math.min(to, Math.max(from, length));
      if (path === undefined || drawn[index] === reach) return;
      drawn[index] = reach;
      path.style.visibility = reach > from ? 'visible' : 'hidden';
      if (reach > from) path.setAttribute('d', upTo(reach));
    });
  };
  const step = (now: number) => {
    frame = 0;
    if (loose === null) return;
    const { top } = box.getBoundingClientRect();
    const to = wanted(loose, top);
    const above = loose.outAt(-top - UNSEEN);
    const below = loose.outAt(page.clientHeight - top + UNSEEN);
    const from = Math.min(below, Math.max(above, out));
    show(glide(from, to, Math.min(LONGEST_FRAME, (now - last) / 1000), isNarrow()), loose);
    last = now;
    if (out !== to) frame = requestAnimationFrame(step);
  };
  const pull = () => {
    if (frame !== 0) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };
  const weave = () => {
    const { top, height } = box.getBoundingClientRect();
    const narrow = isNarrow();
    const starts = [...box.querySelectorAll('[data-curl]')].map(
      (place) => place.getBoundingClientRect().top - top + (narrow ? 22 : 62),
    );
    loose = looseLine(starts, height, narrow);
    svg.setAttribute('viewBox', `0 0 ${loose.width} ${height}`);
    ghost.setAttribute('d', loose.d);
    paths = loose.pieces.map(() => ghost.cloneNode() as SVGPathElement);
    drawn = [];
    group.replaceChildren(...paths);
    show(wanted(loose, top), loose);
  };
  addEventListener('scroll', pull, { passive: true });
  // On paper the whole line is out.
  addEventListener('beforeprint', () => loose !== null && show(loose.total, loose));
  addEventListener('afterprint', pull);
  // In a turn of its own: the browser has just laid the page out.
  let waiting = 0;
  new ResizeObserver(() => {
    clearTimeout(waiting);
    waiting = window.setTimeout(weave);
  }).observe(box);
}
