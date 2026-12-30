import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  GENERAL_AGENT_GRAPH,
  GRAPH_SENTENCES,
  LOOP_MOMENTS,
} from '../../src/lib/diagrams/general.ts';
import { webDrawing } from '../../src/lib/diagrams/guide-drawing.ts';
import { startPull } from '../../src/scripts/pull.ts';
import { startWeb } from '../../src/scripts/web.ts';

// The guides' scripts on a stand-in page, and the places of the names over the
// drawings (reading pages design).

type Listener = (event: { pointerType?: string }) => void;

/** As much of an element as the two scripts use. */
class Stand {
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  attributes: Record<string, string> = {};
  names = new Set<string>();
  listeners: Record<string, Listener> = {};
  childNodes: unknown[] = [];
  hidden = false;
  type = '';
  classList = {
    toggle: (name: string, on: boolean) => (on ? this.names.add(name) : this.names.delete(name)),
  };
  append(...nodes: unknown[]): void {
    this.childNodes.push(...nodes);
  }
  setAttribute(name: string, value: string): void {
    this.attributes[name] = value;
  }
  addEventListener(name: string, listener: Listener): void {
    this.listeners[name] = listener;
  }
  getTotalLength(): number {
    return 100;
  }
  getPointAtLength(length: number): { x: number; y: number } {
    return { x: length, y: 0 };
  }
}

afterEach(() => vi.unstubAllGlobals());

describe('pulling the thread', () => {
  function page(calm: boolean) {
    const pieces = Array.from({ length: 6 }, () => new Stand());
    const on: Record<string, () => void> = {};
    const frames: ((now: number) => void)[] = [];
    vi.stubGlobal('matchMedia', () => ({ matches: calm }));
    vi.stubGlobal('innerHeight', 900);
    vi.stubGlobal('scrollY', 0);
    vi.stubGlobal('document', { documentElement: { scrollHeight: 2400 } });
    vi.stubGlobal('addEventListener', (name: string, listener: () => void) => {
      on[name] = listener;
    });
    vi.stubGlobal('performance', { now: () => 0 });
    vi.stubGlobal('requestAnimationFrame', (frame: (now: number) => void) => frames.push(frame));
    startPull({
      dataset: { pull: 'guide' },
      querySelectorAll: () => pieces,
      getBoundingClientRect: () => ({ top: 200, height: 400 }),
    } as unknown as SVGElement);
    return { pieces, on, frames };
  }

  it('starts at the found problem and shows all of it once scrolled', () => {
    const { pieces, on, frames } = page(false);
    const shown = () => pieces.map((piece) => piece.style['visibility']);
    expect(shown()).toEqual(['visible', 'visible', 'visible', 'hidden', 'hidden', 'hidden']);
    // Really cut off, about halfway: no dashes, which iPhones draw with gaps.
    expect(pieces[1]?.attributes['d']).toMatch(/L100\.0,0\.0$/);
    expect(pieces[2]?.attributes['d']).toMatch(/L52\.0,0\.0$/);
    expect(pieces.every((piece) => piece.style['strokeDasharray'] === undefined)).toBe(true);
    vi.stubGlobal('scrollY', 800);
    on['scroll']?.();
    for (let now = 0; frames.length > 0 && now < 5000; now += 16) frames.shift()!(now);
    expect(pieces.every((piece) => piece.attributes['d']?.endsWith('L100.0,0.0'))).toBe(true);
    expect(shown()).not.toContain('hidden');
  });

  it('touches nothing for readers who want less motion', () => {
    const { pieces, on } = page(true);
    expect(pieces.every((piece) => Object.keys(piece.style).length === 0)).toBe(true);
    expect(on).toEqual({});
  });
});

describe('picking an agent', () => {
  function page() {
    const drawing = webDrawing();
    const items = drawing.knots.map(() => new Stand());
    const says = GRAPH_SENTENCES.map(() => new Stand());
    const list = new Stand();
    const knots = drawing.knots.map(() => new Stand());
    const strands = drawing.strands.map((strand) => {
      const element = new Stand();
      element.dataset['ends'] = strand.ends.join(' ');
      return element;
    });
    vi.stubGlobal('document', { createElement: () => new Stand() });
    startWeb({
      closest: () => ({
        querySelectorAll: (selector: string) => (selector === '.says li' ? says : items),
        querySelector: () => list,
      }),
      querySelectorAll: (selector: string) => (selector === '.knot' ? knots : strands),
    } as unknown as SVGElement);
    const buttons = items.map((item) => item.childNodes.at(-1) as Stand);
    return { buttons, says, knots, strands, list };
  }

  it('opens on the orchestrator, with its own sentence only', () => {
    const { buttons, says, list } = page();
    expect(says.map((sentence) => sentence.hidden)).toEqual([false, true, true, true, true]);
    expect(buttons.map((button) => button.attributes['aria-pressed'])).toEqual([
      'true',
      'false',
      'false',
      'false',
      'false',
    ]);
    expect(list.attributes['aria-live']).toBe('polite');
  });

  it.each(GENERAL_AGENT_GRAPH.agents.map((name, index) => [name, index + 1] as const))(
    'lights the two strands of the %s, and dims the knots it has none to',
    (_name, picked) => {
      const { buttons, says, knots, strands } = page();
      buttons[picked]?.listeners['click']?.({});
      const lit = strands.filter((strand) => strand.names.has('lit'));
      expect(lit.map((strand) => strand.dataset['ends'])).toEqual([`0 ${picked}`, `${picked} 4`]);
      expect(knots.map((knot) => knot.names.has('dim'))).toEqual(
        knots.map((_, index) => ![0, picked, 4].includes(index)),
      );
      expect(says.findIndex((sentence) => !sentence.hidden)).toBe(picked);
    },
  );

  it('follows a mouse that passes over, and not a finger', () => {
    const { buttons, says } = page();
    buttons[4]?.listeners['pointerenter']?.({ pointerType: 'touch' });
    expect(says[0]?.hidden).toBe(false);
    buttons[4]?.listeners['pointerenter']?.({ pointerType: 'mouse' });
    expect(says[4]?.hidden).toBe(false);
  });
});

describe('the names over the loop drawing', () => {
  const css = readFileSync('src/styles/guide-drawing.css', 'utf8');
  const place = (index: number) => {
    const rule =
      new RegExp(`\\.loop li:nth-child\\(${index}\\) \\{([^}]*)\\}`).exec(css)?.[1] ?? '';
    const value = (name: string) => new RegExp(`${name}: ([\\d.]+)`).exec(rule)?.[1];
    return { above: value('bottom') !== undefined, left: Number(value('left') ?? NaN) };
  };

  it('read from left to right in the order things happen', () => {
    const lefts = [1, 2, 3, 4].map((index) => place(index).left);
    expect(lefts).toEqual([...lefts].sort((a, b) => a - b));
  });

  // The drawing's width on a 320, 390, 1024, 1280 and 1440 px screen.
  it.each([280, 350, 535, 670, 753])('never touch at %i px', (width) => {
    const boxes = LOOP_MOMENTS.map((name, index) => {
      const { above, left } = place(index + 1);
      // In the site font at this weight a letter takes 0.46 em, measured in Chromium.
      const wide = name.length * (width < 500 ? 14 : 15) * 0.48;
      const start = Number.isNaN(left) ? width - wide : (left / 100) * width - wide / 2;
      return { above, start, end: start + wide };
    });
    for (const above of [true, false]) {
      const row = boxes.filter((box) => box.above === above);
      row.slice(1).forEach((box, index) => {
        expect(box.start - (row[index]?.end ?? 0)).toBeGreaterThan(4);
      });
    }
    expect(boxes[0]?.start).toBeGreaterThanOrEqual(0);
  });
});
