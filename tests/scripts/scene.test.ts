import { afterEach, describe, expect, it, vi } from 'vitest';
import { stepSeconds } from '../../src/lib/diagrams/scene.ts';
import { SCENE_WORDS } from '../../src/lib/site/copy.ts';
import type { ScenePayload } from '../../src/lib/site/views/scene.ts';
import { startScene } from '../../src/scripts/scene.ts';
import { SCENE_STEPS } from '../diagrams/scene-steps.ts';
import { FakeElement, fakeGl, fakePage, type FakePage } from './fake-page.ts';

// Work scene design: the replay, picking a loop, the keyboard, and what stays without it.

const PAYLOAD: ScenePayload = {
  base: 'https://example.com/',
  start: 1,
  steps: [...SCENE_STEPS],
  words: SCENE_WORDS,
};
/** Long enough for the opening, in frames of 50 ms. */
const OPENED = 60;

function build(options: { gl: unknown; calm?: boolean; width?: number; payload?: string }) {
  const page = fakePage({ payload: JSON.stringify(PAYLOAD), scene: true, ...options });
  const intro = new FakeElement('div');
  intro.className = 'intro';
  const opener = new FakeElement('button');
  opener.className = 'start';
  intro.append(opener);
  page.stage.append(intro);
  page.stage.getBoundingClientRect = () => ({
    top: 0,
    bottom: 900,
    left: 0,
    right: 1440,
    height: 900,
  });
  return { page, intro, opener };
}
const start = (page: FakePage) => startScene(page.section as unknown as HTMLElement);

async function open(options: { calm?: boolean; width?: number } = {}) {
  const painting = fakeGl();
  const built = build({ ...options, gl: painting.gl });
  expect(await start(built.page)).toBe(true);
  const { stage } = built.page;
  const find = (name: string) => stage.querySelector(`.${name}`)!;
  const tags = (parent: FakeElement, tag: string) => parent.all().filter((one) => one.tag === tag);
  const buttons = tags(find('rail'), 'button');
  const pressed = () => buttons.findIndex((one) => one.attributes.get('aria-pressed') === 'true');
  const move = (text: string) =>
    tags(find('panel'), 'button').find((one) => one.textContent === text)!;
  const canvas = tags(stage, 'canvas')[0]!;
  return { ...built, ...painting, find, tags, buttons, pressed, move, canvas };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('a page that cannot show the scene', () => {
  it('keeps its picture and list when the graphics are lost while it starts', async () => {
    const { page, intro } = build({ gl: fakeGl().gl });
    const starting = start(page);
    const canvas = () => page.stage.all().find((one) => one.tag === 'canvas');
    for (let tries = 0; canvas() === undefined && tries < 50; tries += 1) {
      await new Promise((done) => setTimeout(done, 0));
    }
    canvas()!.fire('webglcontextlost');
    expect(await starting).toBe(false);
    expect(page.section.classList.contains('on')).toBe(false);
    expect(page.stage.children).toEqual([intro]);
    expect(page.running()).toBe(false);
  });

  it.each([
    ['no WebGL 2', { gl: null }, 0],
    ['broken shaders', { gl: fakeGl(false).gl }, 1],
    ['data that cannot be read', { gl: fakeGl().gl, payload: '{' }, 1],
  ])('keeps its picture and list: %s', async (_name, options, warnings) => {
    const { page, intro } = build(options);
    expect(await start(page)).toBe(false);
    expect(page.section.classList.contains('on')).toBe(false);
    expect(page.stage.children).toEqual([intro]);
    expect(page.warned).toHaveLength(warnings);
  });

  it('goes back to them when the browser takes the graphics away', async () => {
    const { page, intro, opener, canvas } = await open();
    page.frames(OPENED);
    opener.click();
    canvas.fire('webglcontextlost');
    expect(page.section.classList.contains('on')).toBe(false);
    expect(page.stage.children).toEqual([intro]);
    expect(intro.hidden).toBe(false);
    expect(page.running()).toBe(false);
    page.press('ArrowRight', page.section);
    expect(intro.hidden).toBe(false);
  });
});

describe('the replay', () => {
  it('goes from step to step in the order they happened', async () => {
    const { page, find } = await open();
    page.frames(OPENED);
    const seen = new Set<string>();
    const all = SCENE_STEPS.reduce((sum, step) => sum + stepSeconds(step), 0);
    for (let at = 0; at < all * 20; at += 10) {
      page.frames(10);
      seen.add(find('now-step').textContent);
    }
    expect([...seen]).toEqual(SCENE_STEPS.map((step) => `${step.part}: ${step.name}`));
  });

  it('stands still after Pause, and goes on after Play', async () => {
    const { page, find, drawn } = await open();
    page.frames(OPENED);
    find('pause').click();
    expect(find('pause').textContent).toBe(SCENE_WORDS.play);
    page.frames(3);
    const before = drawn.length;
    page.frames(10);
    expect(drawn.length).toBe(before);
    find('pause').click();
    page.frames(10);
    expect(drawn.length).toBeGreaterThan(before);
  });

  it('keeps the step’s name while paused, and plays that step again', async () => {
    const { page, find, buttons } = await open();
    page.frames(OPENED + 5);
    const name = find('now-step').textContent;
    const marked = () => buttons.findIndex((one) => one.classList.contains('now'));
    const at = marked();
    expect(name).not.toBe('');
    find('pause').click();
    page.frames(40);
    expect([find('now-step').textContent, marked()]).toEqual([name, at]);
    find('pause').click();
    page.frames(3);
    expect([find('now-step').textContent, marked()]).toEqual([name, at]);
  });

  it('stops off screen', async () => {
    const { page } = await open();
    page.see(false);
    expect(page.running()).toBe(false);
  });

  it('is not there with reduced motion: a still scene, and loops at once', async () => {
    const { page, find, drawn, opener } = await open({ calm: true });
    expect(find('pause').hidden).toBe(true);
    page.frames(3);
    const before = drawn.length;
    page.frames(20);
    expect(drawn.length).toBe(before);
    opener.click();
    page.frames(3);
    const items = find('panel')
      .all()
      .filter((one) => one.tag === 'li');
    expect(items.map((one) => one.classList.contains('ahead'))).toEqual([false, false, false]);
    const chosen = drawn.length;
    page.frames(20);
    expect(drawn.length).toBe(chosen);
  });
});

describe('one loop', () => {
  it('lists every check with its result, its reviewer and a link', async () => {
    const { page, find, tags, opener, intro, pressed } = await open();
    page.frames(OPENED);
    opener.click();
    expect(intro.hidden).toBe(true);
    expect(pressed()).toBe(1);
    const panel = find('panel');
    expect(tags(panel, 'h2')[0]!.textContent).toBe('Design');
    expect(FakeElement.focused).toBe(tags(panel, 'h2')[0]);
    expect(tags(panel, 'h3').map((one) => one.textContent)).toEqual([
      'Found 12 problems',
      'Found 9 problems',
      'Passed, with 3 notes',
    ]);
    expect(tags(panel, 'a').map((one) => one.href)).toEqual([
      'https://example.com/b/1',
      'https://example.com/b/2',
      'https://example.com/b/3',
    ]);
    expect(panel.querySelector('.why')!.textContent).toBe(
      'Unsolved problems were counted as solved.',
    );
    expect(panel.querySelector('.out')!.textContent).toBe('Moved on by itself.');
    expect(panel.querySelector('.gold')).toBeNull();
  });

  it('counts in words that fit: none, one, and a check that failed without a finding', async () => {
    const steps = SCENE_STEPS.slice(0, 2).map((step) => ({
      ...step,
      checks: [
        [true, 0],
        [true, 1],
        [false, 1],
        [false, 0],
      ].map(([passed, findings]) => ({ ...step.checks[0]!, passed, findings }) as never),
    }));
    const { page, opener } = build({
      gl: fakeGl().gl,
      payload: JSON.stringify({ ...PAYLOAD, steps }),
    });
    await start(page);
    opener.click();
    const heads = page.stage.all().filter((one) => one.tag === 'h3');
    expect(heads.map((one) => one.textContent)).toEqual([
      'Passed',
      'Passed, with 1 note',
      'Found 1 problem',
      'Did not pass',
    ]);
  });

  it('shows gold for an approved result only, on the rail too', async () => {
    const { find, buttons } = await open();
    const gold = buttons.map((one) => one.querySelector('.gold') !== null);
    expect(gold).toEqual(SCENE_STEPS.map((step) => step.approved));
    buttons[0]!.click();
    expect(find('panel').querySelector('.gold')!.textContent).toBe('A human approved the result.');
  });

  it('shows the checks one after the other, and all of them when paused', async () => {
    const { page, find, buttons } = await open();
    page.frames(OPENED);
    const seen = () =>
      find('panel')
        .all()
        .filter((one) => one.tag === 'li')
        .map((one) => !one.classList.contains('ahead'));
    buttons[1]!.click();
    page.frames(28);
    expect(seen()).toEqual([true, false, false]);
    find('pause').click();
    page.frames(1);
    expect(seen()).toEqual([true, true, true]);
    // The words are never dimmed: they can be read while the marks come in.
    expect(
      find('panel')
        .all()
        .some((one) => 'opacity' in one.style),
    ).toBe(false);
  });

  it('goes to the next, the previous and round the end, and back to the whole build', async () => {
    const { page, intro, buttons, pressed, move, find } = await open();
    page.frames(OPENED);
    buttons[0]!.click();
    move(SCENE_WORDS.previous).click();
    expect(pressed()).toBe(SCENE_STEPS.length - 1);
    move(SCENE_WORDS.next).click();
    expect(pressed()).toBe(0);
    move(SCENE_WORDS.whole).focus();
    move(SCENE_WORDS.whole).click();
    expect(pressed()).toBe(-1);
    expect(intro.hidden).toBe(false);
    expect(find('panel').hidden).toBe(true);
    expect(FakeElement.focused).toBe(buttons[0]);
  });
});

describe('the keyboard', () => {
  it('has one stop on the rail, and names every loop', async () => {
    const { buttons } = await open();
    expect(buttons.map((one) => one.tabIndex)).toEqual([0, ...Array(10).fill(-1)]);
    expect(buttons[0]!.attributes.get('aria-label')).toBe(
      'Planning: Intent, 1 check, last check passed, result approved',
    );
    expect(buttons[1]!.attributes.get('aria-label')).toBe(
      'Receipts: Design, 3 checks, last check passed',
    );
    buttons[4]!.click();
    expect(buttons.findIndex((one) => one.tabIndex === 0)).toBe(4);
  });

  it('steps with the arrows and leaves with Escape, keeping its place', async () => {
    const { page, buttons, pressed, find, tags } = await open();
    page.press('ArrowRight', buttons[0]!);
    expect(pressed()).toBe(0);
    expect(FakeElement.focused).toBe(buttons[0]);
    page.press('ArrowRight', buttons[0]!);
    expect(FakeElement.focused).toBe(buttons[1]);
    page.press('ArrowLeft', tags(find('panel'), 'h2')[0]!);
    expect(pressed()).toBe(0);
    expect(FakeElement.focused).toBe(tags(find('panel'), 'h2')[0]);
    page.press('Escape', page.section);
    expect(pressed()).toBe(-1);
    page.press('Escape', page.section);
    expect(pressed()).toBe(-1);
  });

  it('leaves other keys, other places and the browser’s own shortcuts alone', async () => {
    const { page, pressed } = await open();
    page.press('a', page.section);
    page.press('ArrowRight', new FakeElement('input'));
    page.press('ArrowRight', page.section, { altKey: true });
    expect(pressed()).toBe(-1);
    page.stage.getBoundingClientRect = () => ({
      top: -800,
      bottom: 100,
      left: 0,
      right: 0,
      height: 900,
    });
    page.press('ArrowRight', page.section);
    expect(pressed()).toBe(-1);
  });
});

describe('the pointer', () => {
  /** A place on the canvas with a curl under it. */
  const over = async () => {
    const all = await open();
    all.page.frames(OPENED);
    all.find('pause').click();
    all.page.frames(2);
    for (let x = 1400; x > 400; x -= 8) {
      all.canvas.fire('pointermove', { pointerType: 'mouse', offsetX: x, offsetY: 420 });
      if (!all.find('tip').hidden) return { ...all, x };
    }
    throw new Error('no curl on that line');
  };

  it('names the loop under the mouse, and a click opens it without moving the keyboard', async () => {
    const { canvas, find, tags, x } = await over();
    const name = find('tip').textContent;
    canvas.fire('pointerdown', { clientX: x });
    canvas.fire('pointerup', { offsetX: x, offsetY: 420 });
    expect(name).toContain(tags(find('panel'), 'h2')[0]!.textContent);
    expect(FakeElement.focused).toBeNull();
    canvas.fire('pointerleave');
    expect(find('tip').hidden).toBe(true);
  });

  it('turns the ring with a drag, which opens nothing and stops the replay', async () => {
    const { page, canvas, find, pressed, uniforms } = await open();
    page.frames(OPENED);
    const before = uniforms.get('light');
    canvas.fire('pointerdown', { clientX: 600 });
    canvas.fire('pointermove', { pointerType: 'touch', clientX: 900 });
    canvas.fire('pointerup', { offsetX: 900, offsetY: 420 });
    expect(pressed()).toBe(-1);
    expect(find('pause').textContent).toBe(SCENE_WORDS.play);
    page.frames(5);
    expect(uniforms.get('light')).toEqual(before);
    canvas.fire('pointerdown', { clientX: 600 });
    canvas.fire('pointercancel');
    canvas.fire('pointerup', { offsetX: 1, offsetY: 1 });
    expect(pressed()).toBe(-1);
  });
});

it('works on a phone, where only the agents at work are named', async () => {
  const { page, find, opener } = await open({ width: 390 });
  page.frames(OPENED);
  opener.click();
  page.frames(80);
  const seen = (id: string) => Number(find(`is-${id}`).style['opacity']);
  expect(seen('architecture-reviewer')).toBeGreaterThan(0.9);
  expect(seen('product-lead')).toBe(0);
});
