import { describe, expect, it } from 'vitest';
import { buildThread } from '../../src/lib/diagrams/thread.ts';
import { beadRows, lineRows, startPainter, type Painter } from '../../src/scripts/loop-gl.ts';
import { STEPS } from '../diagrams/thread-steps.ts';
import { fakeGl, FakeElement } from './fake-page.ts';

const thread = buildThread(STEPS);
const NEVER = 1e9;

function canvas(gl: unknown): { element: FakeElement; painter: Painter | null } {
  const element = new FakeElement('canvas');
  element.gl = gl;
  return {
    element,
    painter: startPainter(element as unknown as HTMLCanvasElement)?.create(thread) ?? null,
  };
}

describe('what the painter is given', () => {
  const rows = lineRows(thread);
  const marks = (point: number) => [...rows.slice(point * 11 + 8, point * 11 + 11)];

  it('has one row for each piece of the thread', () => {
    expect(rows.length).toBe((thread.points.length - 1) * 11);
    expect([...rows.slice(6, 8)]).toEqual([0, 1]);
  });

  it('marks a passed curl, a resolved problem, an open one, and the plain thread', () => {
    const [passed, resolved, , last, , open] = thread.curls;
    expect(marks(passed!.from)).toEqual([passed!.at, NEVER, 1]);
    expect(marks(resolved!.at)).toEqual([resolved!.at, last!.at, 2]);
    expect(marks(open!.to - 1)).toEqual([open!.at, NEVER, 2]);
    expect(marks(passed!.to)).toEqual([0, NEVER, 0]);
  });

  it('has a red bead per problem and a gold one per approval', () => {
    const beads = beadRows(thread);
    const gold = Array.from({ length: beads.length / 5 }, (_, at) => beads[at * 5 + 4]);
    expect(gold).toEqual([0, 0, 0, 1, 1]);
  });
});

describe('startPainter', () => {
  it('gives null without WebGL 2, so the still picture stays', () => {
    expect(canvas(null).painter).toBeNull();
  });

  it('throws when the shaders do not link', () => {
    expect(() => canvas(fakeGl(false).gl)).toThrow('bad shader');
  });

  it('draws the lines, then the beads, with the frame it is given', () => {
    const { gl, uniforms, drawn } = fakeGl();
    const { element, painter } = canvas(gl);
    painter!.resize(800, 600);
    expect([element.width, element.height]).toEqual([800, 600]);
    const frame = {
      matrix: new Float32Array(16),
      light: 42,
      distance: 10,
      hush: { from: 1, to: 2, amount: 0.5 },
      chosen: null,
      quiet: [1, 2, 3, 4] as const,
      ratio: 2,
      phone: true,
    };
    painter!.paint(frame);
    expect(drawn).toEqual(['lines', 'beads']);
    expect(uniforms.get('light')).toEqual([42]);
    expect(uniforms.get('quiet')).toEqual([2, 4, 6, 8]);
    expect(uniforms.get('chosen')).toEqual([-9, -9]);
    painter!.paint({ ...frame, phone: false, chosen: { from: 5, to: 9 } });
    expect(uniforms.get('chosen')).toEqual([5, 9]);
  });

  it('is ready only when the card has caught up, and waits no longer when it is lost', async () => {
    const { gl } = fakeGl();
    let done = false;
    let lost = false;
    const slow = new Proxy(gl, {
      get: (target, name: string) =>
        name === 'fenceSync'
          ? () => 'fence'
          : name === 'getSyncParameter'
            ? () => (done ? 'SIGNALED' : 'UNSIGNALED')
            : name === 'isContextLost'
              ? () => lost
              : target[name],
    });
    const element = new FakeElement('canvas');
    element.gl = slow;
    const starting = startPainter(element as unknown as HTMLCanvasElement);
    let ready = 0;
    const wait = () => starting!.ready().then(() => (ready += 1));
    const first = wait();
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(ready).toBe(0);
    done = true;
    await first;
    expect(ready).toBe(1);
    done = false;
    lost = true;
    await wait();
    expect(ready).toBe(2);
  });
});
