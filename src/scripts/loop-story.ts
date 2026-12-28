import {
  cameraStops,
  focusPoint,
  isPhone,
  lean,
  matrixFor,
  project,
  shiftFor,
  spun,
  viewAt,
  type Matrix,
  type Screen,
} from '../lib/diagrams/camera.ts';
import {
  chapterMoment,
  CHAPTERS,
  EXPLORE_FROM,
  hush,
  lightAt,
  lightStops,
  nearestStill,
  presence,
  storyChecks,
  storyTags,
  type ChapterName,
  type TagName,
} from '../lib/diagrams/story-timing.ts';
import { buildThread, staysOpen, unpackSteps, type Thread } from '../lib/diagrams/thread.ts';
import { ease, mix, unitClamp, type Vec } from '../lib/diagrams/vec.ts';
import type { ThreadPayload } from '../lib/site/views/thread.ts';
import { startPainter, type Painter } from './loop-gl.ts';

/**
 * Brings one thread section to life (home loop story design, "What the
 * visitor gets"). Without this script, or without WebGL 2, the section keeps
 * its still picture and its story as ordinary text. Styles are set through
 * the CSSOM only, which the site's security policy allows.
 */

const INTRO_SECONDS = 2.8;
const SPIN_SPEED = 0.045;
const FULL_TURN = 2 * Math.PI;
/** Every so many points of a curl are measured when looking for the nearest one. */
const PICK_STEP = 7;
const ARROWS: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
  PageUp: 10,
  PageDown: -10,
};

function make<K extends keyof HTMLElementTagNameMap>(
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

const move = (element: HTMLElement, x: number, y: number) => {
  element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
};

/** Gives the page a moment, so that starting up never holds back a tap or a scroll. */
const rest = (ms = 0) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Waits until the section is at most a screen away. */
const near = (section: HTMLElement) =>
  new Promise<void>((resolve) => {
    const watcher = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        watcher.disconnect();
        resolve();
      },
      { rootMargin: '100% 0px' },
    );
    watcher.observe(section);
  });

/**
 * Starts the thread in `section`; false when it stays a still picture. The
 * work is cut into short parts, because a slow phone needs half a second for it.
 */
export async function startThread(section: HTMLElement): Promise<boolean> {
  try {
    if (await begin(section)) return true;
  } catch (error) {
    console.warn(error);
  }
  leave(section);
  return false;
}

/** Back to the still picture, with the story as ordinary text. */
function leave(section: HTMLElement): void {
  section.classList.remove('on', 'drawn');
  document.documentElement.classList.remove('in-story');
  document.querySelector('.site-header')?.removeAttribute('style');
  for (const name of ['labels', 'drawing', 'tip', 'pause']) {
    section.querySelectorAll(`.${name}`).forEach((element) => element.remove());
  }
  section.querySelectorAll('[data-chapter]').forEach((element) => element.removeAttribute('style'));
}

/** The element an address names; a broken address names nothing. */
function hashName(hash: string): string {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return '';
  }
}

async function begin(section: HTMLElement): Promise<boolean> {
  const stage = section.querySelector<HTMLElement>('.stage');
  const json = section.dataset['thread'];
  if (stage === null || json === undefined || typeof WebGL2RenderingContext === 'undefined') {
    return false;
  }
  const payload = JSON.parse(json) as ThreadPayload;
  const { words, story } = payload;
  if (story === undefined) {
    await near(section);
  } else {
    // The story's layout is in place before the first paint, so nothing jumps later.
    section.classList.add('on');
    // It made the page longer: a link to a place further down still lands there.
    if (location.hash.length > 1) {
      document.getElementById(hashName(location.hash))?.scrollIntoView();
    }
  }
  await rest();
  const canvas = document.createElement('canvas');
  canvas.className = 'drawing';
  const starting = startPainter(canvas);
  if (starting === null) return false;
  await rest();
  const steps = unpackSteps(payload.steps);
  const thread: Thread = buildThread(steps);
  await rest();
  while (!starting.ready()) await rest(15);
  const painter: Painter = starting.create(thread);
  const { paint, resize } = painter;
  await rest();

  // The parts only this script needs: the canvas, the words on it, and Pause.
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const labels = make('div', 'labels', stage);
  labels.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  canvas.tabIndex = 0;
  const attributes = {
    role: 'slider',
    'aria-label': words.slider,
    'aria-valuemin': '1',
    'aria-valuemax': String(thread.curls.length),
    'aria-valuenow': '1',
    'aria-valuetext': words.none,
  };
  Object.entries(attributes).forEach(([name, value]) => canvas.setAttribute(name, value));
  const tip = make('div', 'tip', stage);
  const tipStep = make('strong', '', tip);
  const tipText = make('p', '', tip);
  const tipLink = make('a', '', tip, words.review);
  tip.hidden = true;
  const pause = make('button', 'pause', stage, words.pause);
  pause.type = 'button';
  pause.hidden = true;

  const focus = story?.focus ?? 0;
  const stops = cameraStops(thread, focus);
  const end = thread.points.length - 1;
  const light = story === undefined ? [] : lightStops(thread, focus);
  const held = story === undefined ? null : storyChecks(thread, focus);
  const middle = focusPoint(thread, focus);
  const own = thread.curls.flatMap((curl, index) => (curl.step === focus ? [index] : []));
  const tags = (story === undefined ? [] : storyTags(thread, focus)).map((tag) => {
    const element = make('span', `tag tag-${tag.name}`, labels, story?.tags[tag.name as TagName]);
    return { ...tag, element, width: 0 };
  });
  const names = thread.parts.map((part) => ({
    ...part,
    element: make('span', 'part', labels, part.name),
  }));
  const chapters = [...stage.querySelectorAll<HTMLElement>('[data-chapter]')].map((element) => ({
    element,
    window: CHAPTERS[element.dataset['chapter'] as ChapterName],
    rect: [0, 0, 0, 0] as [number, number, number, number],
  }));

  const header = document.querySelector<HTMLElement>('.site-header');

  let screen: Screen = { width: 1, height: 1 };
  let ratio = 1;
  let progress = story === undefined ? 1 : 0;
  let goal = progress;
  let intro = calm || story === undefined ? 1 : 0;
  let spin = 0;
  let push = 0;
  let turning = !calm;
  const pointer = { x: 0, y: 0, toX: 0, toY: 0 };
  let drag: { x: number; moved: number } | null = null;
  let chosen = -1;
  let pinned = false;
  let quiet: [number, number, number, number] | null = null;
  let matrix: Matrix = new Float32Array(16);
  let last = performance.now();
  let request = 0;
  let painted = '';

  const measure = () => {
    screen = { width: stage.clientWidth, height: stage.clientHeight };
    ratio = Math.min(devicePixelRatio || 1, 2);
    resize(Math.round(screen.width * ratio), Math.round(screen.height * ratio));
    for (const tag of tags) tag.width = tag.element.offsetWidth;
    for (const { element, rect } of chapters) {
      const left = element.offsetLeft;
      const top = element.offsetTop;
      rect[0] = left - 8;
      rect[1] = screen.height - (top + element.offsetHeight) - 8;
      rect[2] = left + element.offsetWidth - (isPhone(screen) ? 0 : 40);
      rect[3] = screen.height - top + 8;
    }
    painted = '';
  };

  const travel = () => section.offsetHeight - stage.offsetHeight;
  const goTo = (moment: number) => {
    const top = section.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + moment * travel(), behavior: 'instant' });
  };
  const exploring = () => progress > EXPLORE_FROM && intro === 1;
  const place = (point: Vec) => project(matrix, point, screen);
  const curlPoints = (index: number): Vec[] => {
    const curl = thread.curls[index];
    const found: Vec[] = [];
    if (curl === undefined) return found;
    for (let at = curl.from; at < curl.to; at += PICK_STEP) {
      const point = thread.points[at];
      if (point !== undefined) found.push(place(point));
    }
    return found;
  };

  const nearest = (x: number, y: number, reach: number): number => {
    let best = -1;
    let distance = reach;
    thread.curls.forEach((_, index) => {
      for (const point of curlPoints(index)) {
        const away = Math.hypot(point[0] - x, point[1] - y);
        if (away < distance) [distance, best] = [away, index];
      }
    });
    return best;
  };

  const choose = (index: number, keep: boolean) => {
    pinned = keep && index >= 0;
    tip.classList.toggle('pinned', pinned);
    if (index === chosen) return;
    chosen = index;
    const curl = thread.curls[index];
    const step = curl === undefined ? undefined : steps[curl.step];
    const check = curl === undefined ? undefined : step?.checks[curl.check];
    tip.hidden = check === undefined;
    if (curl === undefined || step === undefined || check === undefined) {
      canvas.setAttribute('aria-valuetext', words.none);
      return;
    }
    const verdict = curl.passed ? words.passed : words.problems;
    const count = `${curl.findings} ${curl.findings === 1 ? words.finding : words.findings}`;
    const open = staysOpen(curl) ? ` ${words.open}` : '';
    const text = `${words.check} ${curl.check + 1} ${words.of} ${step.checks.length}: ${verdict}, ${count}.${open}`;
    tipStep.textContent = `${step.part}: ${step.name}`;
    tipText.textContent = text;
    tipLink.href = payload.base + check.review;
    canvas.setAttribute('aria-valuenow', String(index + 1));
    canvas.setAttribute('aria-valuetext', `${step.part}: ${step.name}. ${text}`);
  };

  /** Moves everything one frame on. */
  const advance = (dt: number) => {
    if (story !== undefined) {
      const rect = section.getBoundingClientRect();
      goal = unitClamp(-rect.top / Math.max(1, travel()));
      // The site's header rides along with the story and leaves with it.
      const past = rect.bottom < stage.offsetHeight;
      document.documentElement.classList.toggle('in-story', !past);
      if (header !== null) header.style.top = past ? `${rect.top + scrollY + travel()}px` : '';
    }
    if (calm && story !== undefined) goal = nearestStill(goal);
    progress = calm ? goal : progress + (goal - progress) * (1 - Math.exp(-dt * 7));
    if (Math.abs(goal - progress) < 1e-5) progress = goal;
    // A visitor who already scrolls does not wait for the opening.
    if (intro < 1) intro = Math.min(1, intro + dt / (goal > 0.01 ? 0.5 : INTRO_SECONDS));
    for (const axis of ['x', 'y'] as const) {
      const to = axis === 'x' ? pointer.toX : pointer.toY;
      pointer[axis] += (to - pointer[axis]) * Math.min(1, dt * 4);
      if (Math.abs(to - pointer[axis]) < 1e-3) pointer[axis] = to;
    }
    const free = exploring();
    if (free && turning && chosen < 0 && drag === null) spin += dt * SPIN_SPEED;
    spin += push * dt;
    push = Math.abs(push) < 1e-3 ? 0 : push * Math.exp(-dt * 3);
    if (!free && drag === null) {
      spin -= Math.round(spin / FULL_TURN) * FULL_TURN;
      spin = progress < 0.8 || Math.abs(spin) < 1e-4 ? 0 : spin * Math.exp(-dt * 6);
      if (chosen >= 0) choose(-1, false);
    }
  };

  const showChapters = (dt: number) => {
    let strongest = -1;
    let to: readonly [number, number, number, number] = [-999, -999, -999, -999];
    chapters.forEach(({ element, window, rect }) => {
      const seen = presence(window, progress, 0.028);
      const before = progress < (window[0] + Math.min(window[1], 1)) / 2;
      element.style.opacity = seen.toFixed(3);
      element.classList.toggle('current', seen > 0.5);
      move(element, 0, calm ? 0 : (1 - seen) * (before ? 18 : -18));
      if (seen > strongest) [strongest, to] = [seen, rect];
    });
    const from = quiet ?? to;
    const step = calm ? 1 : Math.min(1, dt * 8);
    const ease4 = (index: 0 | 1 | 2 | 3) => {
      const value = mix(from[index], to[index], step);
      return Math.abs(value - to[index]) < 0.5 ? to[index] : value;
    };
    quiet = [ease4(0), ease4(1), ease4(2), ease4(3)];
    return quiet;
  };

  const showLabels = () => {
    const centre = place(middle);
    const edge = Math.max(...own.flatMap(curlPoints).map((point) => point[0]));
    for (const { element, point, window, width } of tags) {
      const seen = intro < 1 ? 0 : presence(window, progress, 0.02);
      element.style.opacity = seen.toFixed(3);
      const at = thread.points[point];
      if (seen === 0 || at === undefined) continue;
      const [x, y] = place(at);
      const [dx, dy] = [x - centre[0], y - centre[1]];
      const away = Math.hypot(dx, dy) || 1;
      // To the right of every curl of the step; with no room there, inside the curl.
      const outside = dx < 0 ? x + (dx / away) * 24 - width : Math.max(x, edge) + 18;
      const fits = outside + width < screen.width - 12;
      const beside = Math.abs(dx) > Math.abs(dy);
      const left = !beside ? x + (dx / away) * 24 : fits ? outside : x - width - 18;
      const top = y + (beside ? 0 : (dy / away) * 24) - 12;
      move(
        element,
        Math.max(12, Math.min(screen.width - width - 12, left)),
        Math.max(80, Math.min(screen.height - 36, top)),
      );
    }
    const seen = intro < 1 ? 0 : unitClamp((progress - 0.9) / 0.05);
    const hub = place([0, 0, 0]);
    for (const { element, at } of names) {
      element.style.opacity = seen.toFixed(3);
      if (seen === 0) continue;
      const [x, y] = place(at);
      const side = Math.max(-1, Math.min(1, (x - hub[0]) / 260)) * 50 - 50;
      element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(${side.toFixed(1)}%, -50%)`;
    }
  };

  const showTip = () => {
    if (chosen < 0) return;
    const points = curlPoints(chosen);
    const xs = points.map((point) => point[0]);
    const ys = points.map((point) => point[1]);
    const [width, height] = [tip.offsetWidth, tip.offsetHeight];
    const x = (Math.min(...xs) + Math.max(...xs) - width) / 2;
    const above = Math.min(...ys) - height - 14;
    const y = above > 70 ? above : Math.min(Math.max(...ys) + 14, screen.height - height - 8);
    move(tip, Math.max(8, Math.min(screen.width - width - 8, x)), y);
  };

  const draw = (now: number) => {
    request = requestAnimationFrame(draw);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    advance(dt);
    const back = 1 - ease(unitClamp((intro - 0.12) / 0.88));
    const seenFrom = intro < 1 ? mix(progress, 1, back) : progress;
    const box = showChapters(dt);
    // Nothing moved since the last picture: leave it.
    const state = [seenFrom, spin, pointer.x, pointer.y, chosen, ...box].join();
    if (state === painted) return;
    painted = state;

    const free = exploring();
    pause.hidden = !free || calm;
    const view = viewAt(stops, thread.ring, screen, seenFrom);
    const leaning = calm ? view : lean(view, pointer.x, pointer.y);
    // The words stay beside the thread all through the opening.
    const room = intro < 1 ? viewAt(stops, thread.ring, screen, progress).far : view.far;
    const shift = story === undefined ? ([0, 0.02] as const) : shiftFor(screen, room);
    matrix = spun(matrixFor(leaning, screen, shift), spin);
    const opening = mix(light[0]?.[1] ?? end, end, ease(unitClamp(back * 1.6 - 0.3)));
    const curl = thread.curls[chosen];
    paint({
      matrix,
      light:
        story === undefined
          ? end
          : intro < 1 && progress < 0.02
            ? opening
            : lightAt(light, progress),
      distance: view.distance,
      hush: {
        from: (held?.[0].from ?? 0) - 40,
        to: (held?.[2].to ?? 0) + 20,
        amount: held === null || intro < 1 ? 0 : hush(progress),
      },
      chosen: curl ?? null,
      quiet: box,
      ratio,
      phone: isPhone(screen),
    });
    showLabels();
    showTip();
    section.classList.add('drawn');
  };

  const run = (on: boolean) => {
    cancelAnimationFrame(request);
    if (!on) return;
    last = performance.now();
    request = requestAnimationFrame(draw);
  };

  // Exploring: point, tap, drag, or step with the keyboard.
  canvas.addEventListener('pointerdown', (event) => {
    if (!exploring()) return;
    drag = { x: event.clientX, moved: 0 };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse') {
      pointer.toX = (event.offsetX / screen.width) * 2 - 1;
      pointer.toY = (event.offsetY / screen.height) * 2 - 1;
    }
    if (drag !== null) {
      const by = event.clientX - drag.x;
      drag = { x: event.clientX, moved: drag.moved + Math.abs(by) };
      spin += by * 0.005;
      push = calm ? 0 : by * 0.12;
    } else if (!pinned && exploring() && event.pointerType === 'mouse') {
      choose(nearest(event.offsetX, event.offsetY, 26), false);
    }
  });
  canvas.addEventListener('pointerup', (event) => {
    if (drag !== null && drag.moved < 6) choose(nearest(event.offsetX, event.offsetY, 40), true);
    drag = null;
  });
  canvas.addEventListener('pointercancel', () => {
    drag = null;
  });
  canvas.addEventListener('pointerleave', () => {
    if (drag === null && !pinned) choose(-1, false);
  });
  canvas.addEventListener('focus', () => {
    // Only the keyboard gets here before the end: a pointer can choose nothing there.
    if (story !== undefined && canvas.matches(':focus-visible') && !exploring()) goTo(1);
  });
  stage.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') choose(-1, false);
    if (event.target !== canvas) return;
    const count = thread.curls.length;
    const by = ARROWS[event.key];
    const to =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? count - 1
          : by === undefined
            ? undefined
            : chosen < 0
              ? 0
              : Math.max(0, Math.min(count - 1, chosen + by));
    if (to === undefined) return;
    event.preventDefault();
    if (exploring()) choose(to, true);
  });
  pause.addEventListener('click', () => {
    turning = !turning;
    push = 0;
    pause.textContent = turning ? words.pause : words.turn;
  });
  for (const { element } of chapters) {
    element.addEventListener('focusin', () => {
      if (!section.classList.contains('on')) return;
      const name = element.dataset['chapter'] as ChapterName;
      if (Number(element.style.opacity) < 0.9) goTo(chapterMoment(name));
    });
  }
  canvas.addEventListener('webglcontextlost', () => {
    // The browser took the graphics away.
    run(false);
    watcher.disconnect();
    leave(section);
  });

  section.classList.add('on');
  measure();
  new ResizeObserver(measure).observe(stage);
  void document.fonts.ready.then(measure);
  const watcher = new IntersectionObserver(([entry]) => {
    const seen = entry?.isIntersecting ?? false;
    run(seen);
  });
  watcher.observe(stage);
  return true;
}
