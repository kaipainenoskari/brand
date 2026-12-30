import { spawn as realSpawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { describe, expect, it, vi } from 'vitest';
import { checkProcess, type SpawnCheck } from '../../scripts/launch/check-process.ts';

/** The child check (u9 BR1.4, NFR10.40). No test here starts the real check. */

class FakeChild extends EventEmitter {
  kills = 0;
  kill(): boolean {
    this.kills += 1;
    this.emit('close', null);
    return true;
  }
}

/** A spawn that starts nothing, notes its calls and hands out one child. */
function fakeSpawn() {
  const child = new FakeChild();
  const calls: unknown[][] = [];
  const spawn: SpawnCheck = (...call) => {
    calls.push(call);
    return child;
  };
  return { child, calls, spawn };
}

describe('the start', () => {
  it('is the exact constant command, in the root, with no shell and no environment option', async () => {
    const { child, calls, spawn } = fakeSpawn();
    const outcome = checkProcess({ root: '/repo', spawn })();
    child.emit('close', 0);
    expect(await outcome).toBe('passed');
    expect(calls).toEqual([
      [process.execPath, ['run', 'check'], { cwd: '/repo', shell: false, stdio: 'inherit' }],
    ]);
  });

  it('works with a real program that ends with 0', async () => {
    const spawn: SpawnCheck = (_command, _args, options) =>
      realSpawn(process.execPath, ['-e', 'process.exit(0)'], options);
    expect(await checkProcess({ root: process.cwd(), spawn })()).toBe('passed');
  });
});

describe('a failed check', () => {
  it.each([1, 7, null])('is any other exit code: %s', async (code) => {
    const { child, spawn } = fakeSpawn();
    const outcome = checkProcess({ root: '.', spawn })();
    child.emit('close', code);
    expect(await outcome).toBe('failed');
  });

  it('is also a program that cannot start', async () => {
    const { child, spawn } = fakeSpawn();
    const outcome = checkProcess({ root: '.', spawn })();
    child.emit('error', new Error('ENOENT'));
    expect(await outcome).toBe('failed');
    const throwing: SpawnCheck = () => {
      throw new Error('EINVAL');
    };
    expect(await checkProcess({ root: '.', spawn: throwing })()).toBe('failed');
  });
});

describe('Ctrl+C', () => {
  function interruptible(graceMs: number) {
    const { child, spawn } = fakeSpawn();
    let press: () => void = () => undefined;
    let removed = 0;
    const outcome = checkProcess({
      root: '.',
      spawn,
      graceMs,
      onInterrupt: (listener) => {
        press = listener;
        return () => {
          removed += 1;
        };
      },
    })();
    return {
      child,
      outcome,
      press: () => {
        press();
      },
      removed: () => removed,
    };
  }

  it('wins over an exit code of 0', async () => {
    const { child, outcome, press, removed } = interruptible(1000);
    press();
    child.emit('close', 0);
    expect(await outcome).toBe('interrupted');
    expect(child.kills).toBe(0);
    expect(removed()).toBe(1);
  });

  it('kills a child that has not closed after the grace time, and not before', async () => {
    vi.useFakeTimers();
    try {
      const { child, outcome, press } = interruptible(3000);
      press();
      press();
      vi.advanceTimersByTime(2999);
      expect(child.kills).toBe(0);
      vi.advanceTimersByTime(1);
      expect(child.kills).toBe(1);
      expect(await outcome).toBe('interrupted');
    } finally {
      vi.useRealTimers();
    }
  });

  it('is listened for only while the check runs', async () => {
    const before = process.listenerCount('SIGINT');
    const { child, spawn } = fakeSpawn();
    const outcome = checkProcess({ root: '.', spawn })();
    expect(process.listenerCount('SIGINT')).toBe(before + 1);
    child.emit('close', 0);
    await outcome;
    expect(process.listenerCount('SIGINT')).toBe(before);
  });
});
