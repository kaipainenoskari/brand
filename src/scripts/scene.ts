import { matrixFor, project, spun, type Matrix, type Screen } from '../lib/diagrams/camera.ts';
import {
  ballPoints,
  checkAt,
  curlUnder,
  frontOf,
  grown,
  isNarrow,
  KNOTS,
  nameLean,
  onRing,
  reaches,
  sceneShift,
  sceneView,
  spoolPoints,
  stepSeconds,
  strandPoint,
  turnTo,
  type KnotId,
  type Reach,
  type SceneStep,
} from '../lib/diagrams/scene.ts';
import { staysOpen, threadInParts } from '../lib/diagrams/thread.ts';
import { add, ease, mix, mixVec, scale, unitClamp, type Vec } from '../lib/diagrams/vec.ts';
import type { ScenePayload } from '../lib/site/views/scene.ts';
import { startPainter } from './loop-gl.ts';
import { fadeIn, inParts, make, move, pixelRatio, rest, sizeCanvas } from './page.ts';
import { startStrands, type Ink } from './strands.ts';

/**
 * Brings the Work page's scene to life (work scene design): the build replays
 * on the ring, and picking a loop moves the camera in and lists its checks.
 * Without this script, or without WebGL 2, the section keeps its still picture
 * and its plain list of every loop. Styles are set through the CSSOM only.
 */

const LINE: Ink = [0.91, 0.918, 0.93];
const DIM: Ink = [0.36, 0.41, 0.48];
const GOLD: Ink = [1, 0.82, 0.4];
const INKS: Readonly<Record<Reach['ink'], Ink>> = {
  line: LINE,
  good: [0.36, 0.95, 0.77],
  bad: [1, 0.478, 0.478],
  gold: GOLD,
};
/** The agents take this long to grow inside the ring; then the replay starts. */
const OPENING_SECONDS = 2.2;
const STRAND_PIECES = 44;
/** A replay time by which every strand of a step is out. */
const ALL_OUT = 99;
const NOWHERE = [-999, -999, -999, -999] as const;

/** Moves `from` towards `to`, and lands on it. */
const settle = (from: number, to: number, share: number): number => {
  const next = from + (to - from) * Math.min(1, share);
  return Math.abs(to - next) < 1e-3 ? to : next;
};

/** Starts the scene in `section`; false when it stays a still picture. */
export async function startScene(section: HTMLElement): Promise<boolean> {
  try {
    if (await begin(section)) return true;
  } catch (error) {
    console.warn(error);
  }
  leave(section);
  return false;
}

/** Back to the still picture and the plain list. */
function leave(section: HTMLElement): void {
  section.classList.remove('on', 'drawn', 'picked');
  for (const name of ['drawing', 'agents', 'tip', 'panel', 'bar', 'now-step']) {
    section.querySelectorAll(`.${name}`).forEach((element) => element.remove());
  }
  const intro = section.querySelector<HTMLElement>('.intro');
  if (intro !== null) intro.hidden = false;
}

/** Text in which `words between backticks` become code. */
function writeText(parent: HTMLElement, text: string): void {
  text.split('`').forEach((part, index) => {
    if (part !== '') make(index % 2 === 1 ? 'code' : 'span', '', parent, part);
  });
}

async function begin(section: HTMLElement): Promise<boolean> {
  const stage = section.querySelector<HTMLElement>('.stage');
  const intro = section.querySelector<HTMLElement>('.intro');
  const opener = section.querySelector<HTMLElement>('.start');
  const json = section.dataset['scene'];
  if (stage === null || intro === null || json === undefined) return false;
  if (typeof WebGL2RenderingContext === 'undefined') return false;
  const { steps, words, base, start } = JSON.parse(json) as ScenePayload;
  // The layout is in place before the first paint, so nothing jumps later.
  section.classList.add('on');
  await rest();
  const canvas = make('canvas', 'drawing', stage);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fade = fadeIn(canvas, section, calm);
  const gone = new AbortController();
  let stop = () => {};
  // The browser can take the graphics away at any time, also while the scene starts.
  canvas.addEventListener('webglcontextlost', () => {
    gone.abort();
    stop();
    leave(section);
  });
  canvas.setAttribute('aria-hidden', 'true');
  sizeCanvas(canvas, canvas.clientWidth, canvas.clientHeight);
  await rest();
  const starting = startPainter(canvas);
  const weaving = startStrands(canvas);
  if (starting === null || weaving === null) return false;
  await rest();
  const thread = await inParts(threadInParts(steps));
  const end = thread.points.length - 1;
  await rest();
  await Promise.all([starting.ready(), weaving.ready()]);
  const painter = starting.create(thread);
  await rest();
  const strands = weaving.create();
  await rest();

  const curlsOf = steps.map((_, index) => thread.curls.filter((curl) => curl.step === index));
  const reachOf = steps.map((_, index) => reaches(steps, thread, index));

  // The agents, each a ball of the same thread.
  const agents = make('div', 'agents', stage);
  agents.setAttribute('aria-hidden', 'true');
  const knots = KNOTS.map(({ id, at, size, turns }) => ({
    id,
    at: scale(at, thread.ring),
    size: size * thread.ring,
    ink: id === 'oskari' ? GOLD : LINE,
    points: (id === 'record' ? spoolPoints : ballPoints)(size * thread.ring, turns),
    warm: 0,
    label: make('span', `is-${id}`, agents, words.knots[id]),
  }));
  const knot = (id: KnotId) => knots.find((one) => one.id === id);

  const tip = make('div', 'tip', stage);
  tip.setAttribute('aria-hidden', 'true');
  tip.hidden = true;
  const panel = make('div', 'panel', stage);
  panel.hidden = true;
  const nowStep = make('p', 'now-step', stage);
  nowStep.setAttribute('aria-hidden', 'true');
  const bar = make('div', 'bar', stage);
  const rail = make('div', 'rail', bar);
  rail.setAttribute('role', 'group');
  rail.setAttribute('aria-label', words.rail);
  const key = make('p', 'key', bar);
  for (const [mark, meaning] of Object.entries(words.key)) {
    make('i', mark, make('span', '', key, meaning));
  }
  const pause = make('button', 'pause', bar, words.pause);
  pause.type = 'button';
  pause.hidden = calm;

  let screen: Screen = { width: 1, height: 1 };
  let ratio = 1;
  let chosen = -1;
  /** The step on show: the chosen one, or the one the replay has come to. */
  let act = 0;
  let playing = !calm;
  let clock = 0;
  let drift = 0;
  let born = calm ? 1 : 0;
  let near = 0;
  let spin = calm ? frontOf(thread, 0) : 0;
  let push = 0;
  let hover = -1;
  let drag: { x: number; moved: number } | null = null;
  let matrix: Matrix = new Float32Array(16);
  let quiet: readonly [number, number, number, number] = NOWHERE;
  let parts: { element: HTMLElement; begin: number }[] = [];
  let shownStep = -1;
  let painted = '';
  let last = performance.now();
  let request = 0;

  /** True when everything about a step shows at once. */
  const still = () => calm || !playing;

  const measure = () => {
    screen = { width: canvas.clientWidth, height: canvas.clientHeight };
    ratio = pixelRatio();
    painter.resize(Math.round(screen.width * ratio), Math.round(screen.height * ratio));
    // The ring fades behind the words, which stand beside it on a wide screen.
    const beside = (chosen < 0 ? intro : panel).getBoundingClientRect();
    const top = stage.getBoundingClientRect().top;
    quiet = isNarrow(screen)
      ? NOWHERE
      : [
          beside.left - 200,
          screen.height - (beside.bottom - top),
          beside.right - 30,
          screen.height - (beside.top - top),
        ];
    painted = '';
  };

  const setPlaying = (on: boolean) => {
    playing = on;
    pause.textContent = on ? words.pause : words.play;
    // A visitor who stops the replay wants to read: the step shows whole.
    // Play then starts that step again.
    clock = on ? 0 : ALL_OUT;
  };

  const fillPanel = (step: SceneStep, index: number) => {
    panel.replaceChildren();
    parts = [];
    const where = make('p', 'where', panel, step.part);
    make('span', '', where, `${words.loop} ${index + 1} ${words.of} ${steps.length}`);
    const heading = make('h2', '', panel, step.name);
    heading.tabIndex = -1;
    if (step.line !== '') make('p', 'line', panel, step.line);
    if (step.writer !== null) {
      make('p', 'writer', panel, `${words.writer}: ${words.knots[step.writer]}`);
    }
    const list = make('ol', '', panel);
    step.checks.forEach((check, at) => {
      const { passed, findings } = check;
      const item = make('li', passed ? 'ok' : 'bad', list);
      const noun = passed
        ? findings === 1
          ? words.note
          : words.notes
        : findings === 1
          ? words.problem
          : words.problems;
      const verdict =
        findings === 0
          ? passed
            ? words.passed
            : words.notPassed
          : `${passed ? words.passedWith : words.found} ${findings} ${noun}`;
      make('h3', '', item, verdict);
      if (check.quote !== '') writeText(make('blockquote', '', item), check.quote);
      const by = make('p', '', item, `${check.who} · `);
      make('a', '', by, words.review).href = base + check.review;
      parts.push({ element: item, begin: checkAt(at) });
    });
    if (step.outcome !== '') {
      make('p', step.approved ? 'out gold' : 'out', panel, step.outcome);
    }
    const moves = make('div', 'moves', panel);
    for (const [text, to] of [
      [words.previous, index - 1],
      [words.next, index + 1],
      [words.whole, null],
    ] as const) {
      const button = make('button', '', moves, text);
      button.type = 'button';
      button.addEventListener('click', () => {
        if (to === null) close();
        else choose((to + steps.length) % steps.length, 'panel');
      });
    }
    panel.scrollTop = 0;
    return heading;
  };

  const buttons: HTMLButtonElement[] = [];

  /** Shows one loop; `focus` says where the keyboard goes. */
  const choose = (index: number, focus: 'panel' | 'rail' | 'stay') => {
    const step = steps[index];
    const button = buttons[index];
    if (step === undefined || button === undefined) return;
    chosen = index;
    act = index;
    clock = still() ? ALL_OUT : 0;
    intro.hidden = true;
    panel.hidden = false;
    section.classList.add('picked');
    const heading = fillPanel(step, index);
    buttons.forEach((one, at) => {
      one.setAttribute('aria-pressed', String(at === index));
      one.tabIndex = at === index ? 0 : -1;
    });
    // The rail alone scrolls: the page stays where the visitor put it.
    rail.scrollLeft = button.offsetLeft - rail.clientWidth / 2;
    if (focus === 'panel') heading.focus({ preventScroll: true });
    if (focus === 'rail') button.focus({ preventScroll: true });
    measure();
  };

  /** Back to the whole build. */
  const close = () => {
    if (chosen < 0) return;
    const button = buttons[chosen];
    const inside = panel.contains(document.activeElement);
    button?.setAttribute('aria-pressed', 'false');
    chosen = -1;
    clock = playing || calm ? 0 : ALL_OUT;
    panel.hidden = true;
    intro.hidden = false;
    section.classList.remove('picked');
    if (inside) button?.focus({ preventScroll: true });
    measure();
  };

  // The rail: every loop as a real button, one Tab stop in all.
  const groups = new Map<string, HTMLElement>();
  steps.forEach((step, index) => {
    let group = groups.get(step.part);
    if (group === undefined) {
      const box = make('div', 'group', rail);
      make('span', '', box, step.part);
      group = make('div', '', box);
      groups.set(step.part, group);
    }
    const button = make('button', '', group);
    button.type = 'button';
    button.tabIndex = index === 0 ? 0 : -1;
    const count = step.checks.length;
    button.setAttribute(
      'aria-label',
      [
        `${step.part}: ${step.name}`,
        `${count} ${count === 1 ? words.check : words.checks}`,
        step.checks.at(-1)?.passed === true ? words.lastPassed : words.lastNotPassed,
        ...(step.approved ? [words.approved] : []),
      ].join(', '),
    );
    button.setAttribute('aria-pressed', 'false');
    for (const curl of curlsOf[index] ?? []) {
      make('i', curl.passed ? 'ok' : staysOpen(curl) ? 'open' : 'fixed', button);
    }
    if (step.approved) make('i', 'gold', button);
    button.addEventListener('click', () => choose(index, 'panel'));
    buttons.push(button);
  });

  await rest();

  /** One strand, drawn up to `upTo`, with a bright bit at `pulse` on it. */
  const strand = (
    from: Vec,
    to: Vec,
    look: { ink: Ink; alpha: number; width: number },
    upTo: number,
    pulse = -1,
  ) => {
    let before = from;
    for (let index = 1; index <= STRAND_PIECES; index += 1) {
      const t = index / STRAND_PIECES;
      if (t > upTo + 1e-6) break;
      const next = strandPoint(from, to, t);
      const glow = pulse < 0 ? 0 : Math.exp(-(((t - pulse) * 9) ** 2));
      const ink = mixVec(look.ink, LINE, glow * 0.7);
      strands.piece(before, next, ink, look.alpha + glow, look.width * (1 + glow * 1.6));
      before = next;
    }
  };

  /** Moves everything one frame on. */
  const advance = (dt: number) => {
    born = Math.min(1, born + dt / OPENING_SECONDS);
    near = settle(near, chosen >= 0 ? 1 : 0, calm ? 1 : 1 - Math.exp(-dt * 3.4));
    const step = steps[act];
    if (playing) {
      clock += dt;
      drift += dt;
      if (chosen < 0 && born < 1) clock = 0;
      if (chosen < 0 && step !== undefined && clock > stepSeconds(step)) {
        act = (act + 1) % steps.length;
        clock = 0;
      }
    }
    if (drag !== null) return;
    // The step on show comes round to the front.
    const away = turnTo(spin, frontOf(thread, act) + (chosen >= 0 || isNarrow(screen) ? 0 : 0.5));
    if (chosen >= 0) spin += settle(0, away, calm ? 1 : 1 - Math.exp(-dt * 3.2));
    else if (playing) spin += away * (1 - Math.exp(-dt * 0.7 * ease(born)));
    spin += push * dt;
    push = Math.abs(push) < 1e-3 ? 0 : push * Math.exp(-dt * 3);
  };

  const drawKnots = (time: number, active: ReadonlySet<KnotId>, steady: Matrix) => {
    const out = ease(born);
    const middle = knot('orchestrator')?.at ?? [0, 0, 0];
    const record = knot('record')?.at ?? [0, 0, 0];
    for (const { id, at } of knots) {
      const on = active.has(id);
      if (id !== 'orchestrator') {
        const ink = id === 'oskari' ? GOLD : DIM;
        const look = { ink, alpha: on ? 0.75 : 0.42, width: on ? 0.75 : 0.5 };
        strand(middle, at, look, out, on && !still() ? (time / 1.6) % 1.4 : -1);
      }
      if (id !== 'orchestrator' && id !== 'record' && id !== 'oskari') {
        strand(at, record, { ink: DIM, alpha: on ? 0.5 : 0.2, width: 0.45 }, out);
      }
    }
    for (const { id, at, size, ink, points, warm, label } of knots) {
      const angle = time * (0.12 + warm * 0.5);
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const grow = out * (1 + warm * 0.12);
      const shade = mixVec(DIM, ink, 0.25 + 0.75 * warm);
      let before: Vec | null = null;
      for (const [x, y, z] of points) {
        const place: Vec = [
          at[0] + (x * c + z * s) * grow,
          at[1] + y * grow,
          at[2] + (z * c - x * s) * grow,
        ];
        if (before !== null) {
          // The side away from the visitor is darker.
          const toward = ((place[2] - at[2]) * 0.62 + (place[1] - at[1]) * 0.86) / size;
          const depth = 0.12 + 0.88 * unitClamp(toward * 0.5 + 0.5);
          strands.piece(before, place, shade, depth * (0.55 + 0.45 * warm), 1.15);
        }
        before = place;
      }
      const [x, y, w] = project(steady, at, screen);
      const under = project(steady, add(at, [0, -size * 0.3, size * 1.25]), screen)[1] + 8;
      label.style.transform = `translate(${x.toFixed(1)}px, ${under.toFixed(1)}px) translateX(${-100 * nameLean(id, screen)}%)`;
      const seen = w < 0.2 || y < 60 ? 0 : out * (isNarrow(screen) ? warm : 0.62 + 0.38 * warm);
      label.style.opacity = seen.toFixed(3);
    }
  };

  const draw = (now: number) => {
    request = requestAnimationFrame(draw);
    // Small steps while the page opens; later a slow computer keeps up with the clock.
    const dt = Math.min(born < 1 ? 0.05 : 0.12, (now - last) / 1000);
    last = now;
    advance(dt);
    const time = born < 1 && chosen < 0 ? -1 : clock;
    const reach = (reachOf[act] ?? []).filter((one) => grown(time, one.begin) > 0);
    const active = new Set<KnotId>(reach.map((one) => one.from));
    if (active.size > 0) active.add('record');
    for (const one of knots) {
      const to = active.has(one.id) || one.id === 'orchestrator' ? 1 : 0;
      one.warm = settle(one.warm, to, still() ? 1 : dt * 5);
    }
    // Nothing moved since the last picture: leave it.
    const warmth = knots.map((one) => one.warm).join();
    const state = [born, near, act, chosen, clock, drift, spin, hover, warmth].join();
    if (state === painted) {
      fade(dt);
      return;
    }
    painted = state;

    const zoom = ease(near);
    const view = sceneView(thread.ring, screen, zoom, thread.spans[act]?.width ?? 0);
    const steady = matrixFor(view, screen, sceneShift(screen, zoom));
    matrix = spun(steady, spin);
    const curls = curlsOf[act] ?? [];
    const replaying = playing ? ease(born) : 0;
    painter.paint({
      matrix,
      light: end,
      distance: view.distance * mix(1, 1.35, zoom),
      hush: {
        from: (curls[0]?.from ?? 0) - 30,
        to: (curls.at(-1)?.to ?? end) + 40,
        amount: Math.max(zoom * 0.62, replaying * 0.34),
      },
      chosen: thread.curls[hover] ?? null,
      quiet,
      ratio,
      phone: isNarrow(screen),
    });
    strands.clear();
    for (const { from, point, ink, begin } of reach) {
      const source = knot(from);
      if (source === undefined) continue;
      const out = grown(time, begin);
      const pulse = out < 1 || still() ? -1 : ((time - begin) * 0.6) % 1.5;
      const look = { ink: INKS[ink], alpha: 0.85, width: 1 };
      strand(source.at, onRing(thread, point, spin), look, out, pulse);
    }
    drawKnots(drift, active, steady);
    strands.paint(steady, ratio);

    for (const { element, begin } of parts) {
      // Only the mark waits for its strand; the words can be read from the start.
      element.classList.toggle('ahead', grown(time, begin) === 0);
    }
    const onShow = born === 1 && (chosen >= 0 || !calm) ? act : -1;
    if (onShow !== shownStep) {
      buttons[shownStep]?.classList.remove('now');
      buttons[onShow]?.classList.add('now');
      shownStep = onShow;
      const step = steps[onShow];
      nowStep.textContent = step === undefined ? '' : `${step.part}: ${step.name}`;
    }
    fade(dt);
  };

  const run = (on: boolean) => {
    cancelAnimationFrame(request);
    if (!on) return;
    last = performance.now();
    request = requestAnimationFrame(draw);
  };

  const point = (index: number, x: number, y: number) => {
    hover = index;
    canvas.style.cursor = index < 0 ? 'grab' : 'pointer';
    const step = steps[thread.curls[index]?.step ?? -1];
    tip.hidden = step === undefined;
    if (step === undefined) return;
    tip.textContent = `${step.part}: ${step.name}`;
    move(tip, Math.min(x + 16, screen.width - tip.offsetWidth - 8), y + 14);
  };
  const under = (event: PointerEvent, reach: number) =>
    curlUnder(thread, matrix, screen, [event.offsetX, event.offsetY], reach);

  canvas.addEventListener('pointerdown', (event) => {
    drag = { x: event.clientX, moved: 0 };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (drag !== null) {
      const by = event.clientX - drag.x;
      drag = { x: event.clientX, moved: drag.moved + Math.abs(by) };
      spin += by * 0.005;
      push = calm ? 0 : by * 0.1;
      // A visitor who turns the ring wants to look, not to watch.
      if (drag.moved > 8 && chosen < 0 && playing) setPlaying(false);
    } else if (event.pointerType === 'mouse') {
      point(under(event, 22), event.offsetX, event.offsetY);
    }
  });
  canvas.addEventListener('pointerup', (event) => {
    const curl = drag !== null && drag.moved < 6 ? thread.curls[under(event, 34)] : undefined;
    drag = null;
    if (curl !== undefined) choose(curl.step, 'stay');
  });
  canvas.addEventListener('pointercancel', () => {
    drag = null;
  });
  canvas.addEventListener('pointerleave', () => point(-1, 0, 0));
  pause.addEventListener('click', () => setPlaying(!playing));
  opener?.addEventListener('click', () => choose(start, 'panel'));

  document.addEventListener(
    'keydown',
    (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target as Node;
      // The scene's own keys work inside it, and when nothing on the page has the keyboard.
      if (!section.contains(target) && !target.contains(section)) return;
      if (stage.getBoundingClientRect().bottom < stage.clientHeight / 2) return;
      if (event.key === 'Escape') {
        close();
        return;
      }
      const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (by === 0) return;
      event.preventDefault();
      const from = chosen >= 0 || by < 0 ? act : act - 1;
      const focus = rail.contains(target) ? 'rail' : panel.contains(target) ? 'panel' : 'stay';
      choose((from + by + steps.length) % steps.length, focus);
    },
    { signal: gone.signal },
  );
  await rest();
  measure();
  await rest();
  if (gone.signal.aborted) return false;
  new ResizeObserver(measure).observe(stage);
  void document.fonts.ready.then(measure);
  const watcher = new IntersectionObserver(([entry]) => run(entry?.isIntersecting ?? false));
  watcher.observe(stage);
  stop = () => {
    run(false);
    watcher.disconnect();
  };
  return true;
}
