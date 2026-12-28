import { afterEach, describe, expect, it, vi } from 'vitest';
import { CHAPTERS } from '../../src/lib/diagrams/story-timing.ts';
import { THREAD_WORDS } from '../../src/lib/site/copy.ts';
import { threadPayload } from '../../src/lib/site/views/thread.ts';
import { startThread } from '../../src/scripts/loop-story.ts';
import { FOCUS, STEPS } from '../diagrams/thread-steps.ts';
import { fakeGl, fakePage, type FakePage } from './fake-page.ts';

const TAGS = {
  write: 'Write',
  check: 'Check',
  problem: 'Problem found',
  fix: 'Fix',
  again: 'Check again',
  passed: 'Passed',
};
const NAMES = Object.keys(CHAPTERS);
const CURLS = STEPS.flatMap((step) => step.checks).length;
const start = (page: FakePage) => startThread(page.section as unknown as HTMLElement);

async function open(
  options: { story?: boolean; calm?: boolean; width?: number; hash?: string } = {},
) {
  const painting = fakeGl();
  const story = options.story ?? true;
  const page = fakePage({
    ...options,
    payload: JSON.stringify(threadPayload(STEPS, story ? { focus: FOCUS, tags: TAGS } : undefined)),
    gl: painting.gl,
    chapters: story ? NAMES : [],
  });
  const started = await start(page);
  const find = (name: string) => page.stage.querySelector(`.${name}`)!;
  const canvas = page.stage.children.find((one) => one.tag === 'canvas')!;
  const seen = () =>
    page.chapters.filter((one) => Number(one.style['opacity']) > 0.5).map((one) => one.dataset);
  return { page, started, find, canvas, seen, ...painting };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('a page that cannot show the thread', () => {
  it('stays a still picture without WebGL 2', async () => {
    const page = fakePage({ payload: JSON.stringify(threadPayload(STEPS)), gl: null });
    expect(await start(page)).toBe(false);
    expect(page.section.classList.contains('on')).toBe(false);
    expect(page.stage.children).toEqual([]);
  });

  it('stays a still picture, with a warning, when the shaders fail', async () => {
    const page = fakePage({ payload: JSON.stringify(threadPayload(STEPS)), gl: fakeGl(false).gl });
    expect(await start(page)).toBe(false);
    expect(page.warned).toHaveLength(1);
  });

  it('does nothing in a section without data', async () => {
    expect(await start(fakePage({ payload: undefined, gl: null }))).toBe(false);
  });
});

describe('the first paint', () => {
  it('already has the story’s layout, before the graphics are ready', async () => {
    const page = fakePage({
      payload: JSON.stringify(threadPayload(STEPS, { focus: FOCUS, tags: TAGS })),
      gl: null,
      chapters: NAMES,
    });
    const started = start(page);
    expect(page.section.classList.contains('on')).toBe(true);
    expect(await started).toBe(false);
    expect(page.section.classList.contains('on')).toBe(false);
  });
});

it('gives the story back as plain text when anything fails on the way', async () => {
  const page = fakePage({
    payload: JSON.stringify(threadPayload(STEPS, { focus: FOCUS, tags: TAGS })),
    gl: new Proxy(
      {},
      {
        get: () => () => {
          throw new Error('no graphics today');
        },
      },
    ),
    chapters: NAMES,
  });
  expect(await start(page)).toBe(false);
  expect(page.section.classList.contains('on')).toBe(false);
  expect(page.stage.children).toEqual(page.chapters);
  expect(page.warned).toHaveLength(1);
});

describe('the scroll story', () => {
  it('shows one chapter at a time, in order, down the page', async () => {
    const { page, started, seen } = await open();
    expect(started).toBe(true);
    page.frames(80);
    const order = [0, 0.17, 0.29, 0.42, 0.56, 0.7, 1].flatMap((at) => {
      page.scroll(at);
      page.frames(80);
      return seen().map((data) => data['chapter']);
    });
    expect(order).toEqual(NAMES);
  });

  it('lets the mouse reach only the chapter that is shown', async () => {
    const { page } = await open();
    page.scroll(0.56);
    page.frames(80);
    const shown = page.chapters.filter((one) => one.classList.contains('current'));
    expect(shown.map((one) => one.dataset['chapter'])).toEqual(['passed']);
  });

  it('moves the light along the thread to its end', async () => {
    const { page, uniforms } = await open();
    page.scroll(0.3);
    page.frames(80);
    const early = uniforms.get('light')![0]!;
    page.scroll(1);
    page.frames(80);
    expect(uniforms.get('light')![0]).toBeGreaterThan(early);
  });

  it('shows the words on the thread at their time, inside the screen', async () => {
    const { page, find } = await open({ width: 390 });
    page.scroll(0.29);
    page.frames(80);
    const tag = find('tag-problem');
    expect(tag.style['opacity']).toBe('1.000');
    const left = Number(/translate\((-?[\d.]+)px/.exec(tag.style['transform']!)?.[1]);
    expect(left).toBeGreaterThanOrEqual(12);
    expect(left + tag.offsetWidth).toBeLessThanOrEqual(390);
    expect(find('tag-passed').style['opacity']).toBe('0.000');
  });

  it('leaves the picture alone while nothing moves, and stops off screen', async () => {
    const { page, drawn } = await open();
    page.scroll(0.42);
    page.frames(200);
    const before = drawn.length;
    page.frames(20);
    expect(drawn.length).toBe(before);
    page.see(false);
    expect(page.running()).toBe(false);
  });

  it('keeps the header with the story, and lets it go afterwards', async () => {
    const { page } = await open();
    page.scroll(0.5);
    page.frames(2);
    expect(page.html.classList.contains('in-story')).toBe(true);
    page.scroll(1.05);
    page.frames(2);
    expect(page.html.classList.contains('in-story')).toBe(false);
    expect(page.header.style['top']).toMatch(/px$/);
  });

  it('scrolls to a chapter when its link gets the focus', async () => {
    const { page } = await open();
    page.frames(80);
    page.chapters[4]!.fire('focusin');
    expect(page.scrolled.at(-1)).toBeCloseTo(0.56);
  });

  it('still lands on a place further down when the address names one', async () => {
    const { page } = await open({ hash: '#proof' });
    expect(page.linked.scrollIntoView).toHaveBeenCalledOnce();
  });

  it('goes back to plain text when the browser takes the graphics away', async () => {
    const { page, canvas } = await open();
    page.frames(80);
    canvas.fire('webglcontextlost');
    expect(page.section.classList.contains('on')).toBe(false);
    expect(page.stage.children).toEqual(page.chapters);
    expect(page.chapters.every((one) => Object.keys(one.style).length === 0)).toBe(true);
    expect(page.running()).toBe(false);
    page.chapters[4]!.fire('focusin');
    expect(page.scrolled).toEqual([]);
  });

  it('starts as usual when the address ends in a broken name', async () => {
    const { started, page } = await open({ hash: '#100%' });
    expect(started).toBe(true);
    expect(page.linked.scrollIntoView).not.toHaveBeenCalled();
  });
});

describe('reduced motion', () => {
  it('jumps between stills, with no turning and no Pause', async () => {
    const { page, find, drawn, uniforms } = await open({ calm: true });
    page.frames(3);
    expect(page.chapters[0]!.style['opacity']).toBe('1.000');
    page.scroll(0.25);
    page.frames(2);
    const light = uniforms.get('light');
    page.scroll(0.3);
    page.frames(2);
    expect(uniforms.get('light')).toEqual(light);
    page.scroll(1);
    page.frames(2);
    const before = drawn.length;
    page.frames(40);
    expect(drawn.length).toBe(before);
    expect(find('pause').hidden).toBe(true);
  });
});

describe('exploring', () => {
  const ready = async () => {
    const all = await open({ story: false });
    all.page.frames(3);
    return all;
  };

  it('is open at once on a page without the story', async () => {
    const { find, canvas } = await ready();
    expect(find('pause').hidden).toBe(false);
    expect(canvas.attributes.get('aria-valuemax')).toBe(String(CURLS));
  });

  it('steps through every check with the keyboard and says each one', async () => {
    const { page, canvas, find } = await ready();
    const key = (name: string) => page.stage.fire('keydown', { key: name, target: canvas });
    const now = () => canvas.attributes.get('aria-valuenow');
    key('ArrowRight');
    expect(now()).toBe('1');
    key('ArrowRight');
    expect(now()).toBe('2');
    const text = canvas.attributes.get('aria-valuetext')!;
    expect(text).toContain('Receipts: Design');
    expect(text).toContain(`12 ${THREAD_WORDS.findings}`);
    key('End');
    expect(now()).toBe(String(CURLS));
    key('ArrowRight');
    expect(now()).toBe(String(CURLS));
    key('PageDown');
    key('Home');
    expect(now()).toBe('1');
    key('a');
    expect(now()).toBe('1');
    page.frames(1);
    expect(find('tip').hidden).toBe(false);
    key('Escape');
    expect(find('tip').hidden).toBe(true);
    expect(canvas.attributes.get('aria-valuetext')).toBe(THREAD_WORDS.none);
  });

  it('says so when a check was never run again, and links its review', async () => {
    const { page, canvas, find } = await ready();
    page.stage.fire('keydown', { key: 'Home', target: canvas });
    for (let at = 0; at < 5; at += 1) {
      page.stage.fire('keydown', { key: 'ArrowRight', target: canvas });
    }
    expect(canvas.attributes.get('aria-valuetext')).toContain(THREAD_WORDS.open);
    expect(find('tip').children.at(-1)?.href).toBe('c/2');
  });

  it('chooses the curl under a tap, and nothing on empty ground', async () => {
    const { page, canvas, find } = await ready();
    let hit = false;
    for (let x = 200; x < 1300 && !hit; x += 10) {
      canvas.fire('pointerdown', { clientX: x });
      canvas.fire('pointerup', { offsetX: x, offsetY: 450 });
      hit = !find('tip').hidden;
    }
    expect(hit).toBe(true);
    expect(find('tip').classList.contains('pinned')).toBe(true);
    canvas.fire('pointerdown', { clientX: 1 });
    canvas.fire('pointerup', { offsetX: 1, offsetY: 1 });
    expect(find('tip').hidden).toBe(true);
    page.frames(1);
  });

  it('follows the mouse, and lets go when it leaves', async () => {
    const { canvas, find } = await ready();
    let x = 200;
    while (find('tip').hidden && x < 1300) {
      x += 10;
      canvas.fire('pointermove', { pointerType: 'mouse', offsetX: x, offsetY: 450 });
    }
    expect(find('tip').hidden).toBe(false);
    canvas.fire('pointerleave');
    expect(find('tip').hidden).toBe(true);
  });

  it('turns with a drag, which chooses nothing', async () => {
    const { page, canvas, find } = await ready();
    const place = () => page.stage.querySelector('.part')!.style['transform'];
    find('pause').fire('click');
    page.frames(3);
    const before = place();
    canvas.fire('pointerdown', { clientX: 600 });
    canvas.fire('pointermove', { pointerType: 'touch', clientX: 800 });
    canvas.fire('pointerup', { offsetX: 800, offsetY: 450 });
    page.frames(1);
    expect(place()).not.toBe(before);
    expect(find('tip').hidden).toBe(true);
    canvas.fire('pointerdown', { clientX: 600 });
    canvas.fire('pointercancel');
  });

  it('stands still after Pause and turns again after', async () => {
    const { page, find, drawn } = await ready();
    const button = find('pause');
    button.fire('click');
    expect(button.textContent).toBe(THREAD_WORDS.turn);
    page.frames(3);
    const before = drawn.length;
    page.frames(10);
    expect(drawn.length).toBe(before);
    button.fire('click');
    page.frames(10);
    // Lines and beads, each frame.
    expect(drawn.length).toBe(before + 20);
  });

  it('takes the keyboard to the end of the story before exploring', async () => {
    const { page, canvas, find } = await open();
    page.frames(80);
    page.stage.fire('keydown', { key: 'ArrowRight', target: canvas });
    expect(find('tip').hidden).toBe(true);
    canvas.fire('focus');
    expect(page.scrolled.at(-1)).toBeCloseTo(1);
    page.frames(120);
    page.stage.fire('keydown', { key: 'ArrowRight', target: canvas });
    expect(find('tip').hidden).toBe(false);
    page.scroll(0.2);
    page.frames(120);
    expect(find('tip').hidden).toBe(true);
  });
});
