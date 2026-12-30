import { endOnScreen, glide, looseLine, type Loose } from '../lib/diagrams/loose.ts';
import { NARROW_WIDTH } from '../lib/diagrams/scene.ts';

/** A frame after a pause counts as no longer than this, in seconds. */
const LONGEST_FRAME = 0.05;

/**
 * Pulls the loose thread down beside a list as the page scrolls. The
 * words are ordinary text: without this script only the line is missing.
 */
export function startLoose(box: HTMLElement): void {
  const svg = box.querySelector('svg');
  const [ghost, line] = box.querySelectorAll('path');
  if (svg === null || ghost === undefined || line === undefined) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const page = document.documentElement;
  let loose: Loose | null = null;
  let out = 0;
  let frame = 0;
  let last = 0;

  /** How much of the line should be out for where the page is now. */
  const wanted = ({ total, outAt }: Loose): number => {
    if (calm) return total;
    const room = page.scrollHeight - page.clientHeight - scrollY;
    const end = endOnScreen(page.clientHeight, room, innerWidth <= NARROW_WIDTH);
    return outAt(end - box.getBoundingClientRect().top);
  };
  const show = (length: number, { total }: Loose) => {
    out = length;
    line.style.strokeDashoffset = String(total - length);
  };
  const step = (now: number) => {
    frame = 0;
    if (loose === null) return;
    const to = wanted(loose);
    show(glide(out, to, Math.min(LONGEST_FRAME, (now - last) / 1000)), loose);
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
    const narrow = innerWidth <= NARROW_WIDTH;
    const starts = [...box.querySelectorAll('[data-curl]')].map(
      (place) => place.getBoundingClientRect().top - top + (narrow ? 22 : 62),
    );
    loose = looseLine(starts, height, narrow);
    svg.setAttribute('viewBox', `0 0 ${loose.width} ${height}`);
    ghost.setAttribute('d', loose.d);
    line.setAttribute('d', loose.d);
    line.style.strokeDasharray = String(loose.total);
    show(wanted(loose), loose);
  };
  addEventListener('scroll', pull, { passive: true });
  new ResizeObserver(weave).observe(box);
}
