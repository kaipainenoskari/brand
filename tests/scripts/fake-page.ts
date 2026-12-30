import { vi } from 'vitest';

/** The few parts of a browser page that the thread's script touches, and no more. */

type Listener = (event: Record<string, unknown>) => void;

export class FakeElement {
  className = '';
  textContent = '';
  hidden = false;
  scrollLeft = 0;
  scrollTop = 0;
  tabIndex = -1;
  type = '';
  href = '';
  width = 0;
  height = 0;
  offsetLeft = 10;
  offsetTop = 500;
  offsetWidth = 100;
  offsetHeight = 40;
  clientWidth = 1440;
  clientHeight = 900;
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  attributes = new Map<string, string>();
  children: FakeElement[] = [];
  parent: FakeElement | null = null;
  focusVisible = true;
  gl: unknown = null;
  static focused: FakeElement | null = null;
  private names = new Set<string>();
  private listeners = new Map<string, Listener[]>();
  readonly tag: string;

  constructor(tag: string) {
    this.tag = tag;
  }

  classList = {
    add: (...names: string[]) => names.forEach((name) => this.names.add(name)),
    remove: (...names: string[]) => names.forEach((name) => this.names.delete(name)),
    contains: (name: string) => this.names.has(name),
    toggle: (name: string, on: boolean) => (on ? this.names.add(name) : this.names.delete(name)),
  };
  append(child: FakeElement): void {
    child.parent = this;
    this.children.push(child);
  }
  replaceChildren(): void {
    this.children = [];
  }
  contains(other: unknown): boolean {
    return other === this || this.children.some((child) => child.contains(other));
  }
  click(): void {
    this.fire('click');
  }
  focus = () => {
    FakeElement.focused = this;
  };
  remove(): void {
    if (this.parent) this.parent.children = this.parent.children.filter((one) => one !== this);
  }
  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }
  removeAttribute(name: string): void {
    if (name === 'style') this.style = {};
    this.attributes.delete(name);
  }
  all(): FakeElement[] {
    return this.children.flatMap((child) => [child, ...child.all()]);
  }
  /** Knows `.name` and `[data-name]` only. */
  querySelectorAll(selector: string): FakeElement[] {
    const data = /^\[data-(\w+)\]$/.exec(selector)?.[1];
    return this.all().filter((one) =>
      data === undefined
        ? one.className.split(' ').includes(selector.slice(1))
        : one.dataset[data] !== undefined,
    );
  }
  querySelector(selector: string): FakeElement | null {
    return this.querySelectorAll(selector)[0] ?? null;
  }
  addEventListener(name: string, listener: Listener): void {
    this.listeners.set(name, [...(this.listeners.get(name) ?? []), listener]);
  }
  fire(name: string, event: Record<string, unknown> = {}): void {
    const full = { target: this, preventDefault: vi.fn(), pointerId: 1, ...event };
    this.listeners.get(name)?.forEach((listener) => listener(full));
  }
  matches(): boolean {
    return this.focusVisible;
  }
  setPointerCapture(): void {}
  scrollIntoView = vi.fn();
  getBoundingClientRect = () => ({ top: 0, bottom: 0, left: 0, right: 0, height: 0 });
  getContext(): unknown {
    return this.gl;
  }
}

/** A WebGL 2 context that accepts everything and remembers what it drew. */
export function fakeGl(linked = true) {
  const uniforms = new Map<string, number[]>();
  const drawn: string[] = [];
  const known: Record<string, unknown> = {
    getProgramParameter: () => linked,
    getProgramInfoLog: () => 'bad shader',
    createProgram: () => ({}),
    createShader: () => ({}),
    createBuffer: () => ({}),
    createVertexArray: () => ({}),
    fenceSync: () => null,
    getUniformLocation: (_program: unknown, name: string) => name,
    uniform1f: (name: string, ...value: number[]) => uniforms.set(name, value),
    uniform2f: (name: string, ...value: number[]) => uniforms.set(name, value),
    uniform3f: (name: string, ...value: number[]) => uniforms.set(name, value),
    uniform4f: (name: string, ...value: number[]) => uniforms.set(name, value),
    drawArraysInstanced: () => drawn.push('lines'),
    drawArrays: () => drawn.push('beads'),
  };
  const gl = new Proxy(known, {
    get: (target, name: string) =>
      name in target ? target[name] : /^[A-Z_0-9]+$/.test(name) ? name : () => undefined,
  });
  return { gl, uniforms, drawn };
}

export interface FakePage {
  section: FakeElement;
  stage: FakeElement;
  html: FakeElement;
  header: FakeElement;
  chapters: FakeElement[];
  warned: unknown[];
  scrolled: number[];
  linked: FakeElement;
  /** Scrolls to a part of the story, 0 to 1. */
  scroll: (progress: number) => void;
  /** Runs this many frames of 50 ms. */
  frames: (count: number) => void;
  see: (on: boolean) => void;
  /** Presses a key with the keyboard on `target`. */
  press: (key: string, target: FakeElement, more?: Record<string, unknown>) => void;
  running: () => boolean;
}

const TRAVEL = 6000;
const HEIGHT = 900;

export function fakePage(options: {
  payload: string | undefined;
  /** Work's scene in place of Home's thread. */
  scene?: boolean;
  gl: unknown;
  chapters?: readonly string[];
  calm?: boolean;
  width?: number;
  hash?: string;
}): FakePage {
  const section = new FakeElement('section');
  const stage = new FakeElement('div');
  stage.className = 'stage';
  stage.clientWidth = options.width ?? 1440;
  stage.offsetHeight = HEIGHT;
  section.offsetHeight = HEIGHT + TRAVEL;
  if (options.payload !== undefined) {
    section.dataset[options.scene ? 'scene' : 'thread'] = options.payload;
  }
  section.append(stage);
  const chapters = (options.chapters ?? []).map((name) => {
    const chapter = new FakeElement('div');
    chapter.dataset['chapter'] = name;
    stage.append(chapter);
    return chapter;
  });
  const html = new FakeElement('html');
  const header = new FakeElement('header');
  const linked = new FakeElement('div');
  const page = { warned: [] as unknown[], scrolled: [] as number[] };
  let scrollTop = 0;
  section.getBoundingClientRect = () => ({
    top: -scrollTop,
    bottom: HEIGHT + TRAVEL - scrollTop,
    left: 0,
    right: 0,
    height: HEIGHT + TRAVEL,
  });

  let now = 0;
  let pending: { id: number; run: (now: number) => void } | null = null;
  let id = 0;
  let see: (on: boolean) => void = () => undefined;
  const keys: Listener[] = [];
  FakeElement.focused = null;
  vi.stubGlobal('document', {
    addEventListener: (_name: string, run: Listener, { signal }: { signal: AbortSignal }) => {
      keys.push((event) => {
        if (!signal.aborted) run(event);
      });
    },
    get activeElement() {
      return FakeElement.focused;
    },
    createElement: (tag: string) => {
      const element = new FakeElement(tag);
      if (tag === 'canvas') {
        element.gl = options.gl;
        element.clientWidth = options.width ?? 1440;
      }
      return element;
    },
    querySelector: () => header,
    documentElement: html,
    getElementById: (id: string) => (id === '' ? null : linked),
    fonts: { ready: Promise.resolve() },
  });
  vi.stubGlobal('WebGL2RenderingContext', class {});
  vi.stubGlobal('matchMedia', () => ({ matches: options.calm ?? false }));
  vi.stubGlobal('devicePixelRatio', 3);
  vi.stubGlobal('scrollY', 0);
  vi.stubGlobal('location', { hash: options.hash ?? '' });
  vi.stubGlobal('performance', { now: () => now });
  vi.stubGlobal('scrollTo', ({ top }: { top: number }) => {
    // `top` counts from the page's start, the section's rectangle from the screen's.
    page.scrolled.push((top + scrollTop) / TRAVEL);
    scrollTop += top;
  });
  vi.stubGlobal('requestAnimationFrame', (run: (now: number) => void) => {
    pending = { id: (id += 1), run };
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (which: number) => {
    if (pending?.id === which) pending = null;
  });
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
    },
  );
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        see = (on) => callback([{ isIntersecting: on }]);
      }
      observe(): void {
        see(true);
      }
      disconnect(): void {}
    },
  );
  vi.spyOn(console, 'warn').mockImplementation((problem: unknown) => page.warned.push(problem));
  return {
    ...page,
    section,
    stage,
    html,
    header,
    chapters,
    linked,
    see: (on) => see(on),
    press: (key, target, more = {}) =>
      keys.forEach((run) => run({ key, target, preventDefault: vi.fn(), ...more })),
    running: () => pending !== null,
    scroll: (progress) => {
      scrollTop = progress * TRAVEL;
    },
    frames: (count) => {
      for (let frame = 0; frame < count; frame += 1) {
        now += 50;
        const next = pending;
        pending = null;
        next?.run(now);
      }
    },
  };
}
