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

/** Gives the page a moment, so that starting up never holds back a tap or a scroll. */
export const rest = (ms = 0) => new Promise<void>((resolve) => setTimeout(resolve, ms));
