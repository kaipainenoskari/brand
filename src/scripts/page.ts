/** The few things both of the site's scripts do to the page. */

export function make<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  parent: Element,
  text = '',
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  parent.append(element);
  return element;
}

/** The size a canvas is painted at: sharp, but never more than twice the page's own pixels. */
export const pixelRatio = () => Math.min(devicePixelRatio || 1, 2);

/** Gives a canvas its size before the graphics start, so they are set up once. */
export function sizeCanvas(canvas: HTMLCanvasElement, width: number, height: number): void {
  canvas.width = Math.round(width * pixelRatio());
  canvas.height = Math.round(height * pixelRatio());
}

export const move = (element: HTMLElement, x: number, y: number) => {
  element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
};

export const show = (element: HTMLElement, seen: number) => {
  element.style.opacity = seen.toFixed(3);
};

const FADE_SECONDS = 0.45;

/**
 * Lets the canvas come up over the still picture, which goes once it is
 * covered. An unpainted canvas is black, so it starts out invisible. Call the
 * answer once a frame, after painting.
 */
export function fadeIn(canvas: HTMLElement, section: HTMLElement, calm: boolean) {
  let seen = 0;
  show(canvas, 0);
  return (dt: number): void => {
    if (seen === 1) return;
    seen = calm ? 1 : Math.min(1, seen + dt / FADE_SECONDS);
    show(canvas, seen);
    if (seen === 1) section.classList.add('drawn');
  };
}

/** Gives the page a moment, so that starting up never holds back a tap or a scroll. */
export const rest = (ms = 0) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** The page works at most this long at a time, in milliseconds. */
const AT_ONCE = 6;

/** Runs work that comes in short parts, and rests whenever it has gone on for long enough. */
export async function inParts<T>(work: Generator<void, T>): Promise<T> {
  let since = performance.now();
  for (;;) {
    const { done, value } = work.next();
    if (done === true) return value;
    if (performance.now() - since < AT_ONCE) continue;
    await rest();
    since = performance.now();
  }
}
