import { spawn as nodeSpawn } from 'node:child_process';

/**
 * Starts `bun run check` and gives back one word (u9 BR1.4, NFR10.40,
 * TS-U9-4). The check's output goes straight to the terminal, and the outcome
 * has no field for text, so launch can never read it (ADR-003). The program,
 * its arguments and its options are constants.
 */

export type CheckOutcome = 'passed' | 'failed' | 'interrupted';
export type CheckPort = () => Promise<CheckOutcome>;

/** The part of a child process that launch uses. */
export interface CheckChild {
  once(event: 'close', listener: (code: number | null) => void): unknown;
  once(event: 'error', listener: (error: Error) => void): unknown;
  kill(): boolean;
}

export interface SpawnOptions {
  cwd: string;
  shell: false;
  stdio: 'inherit';
}

export type SpawnCheck = (command: string, args: string[], options: SpawnOptions) => CheckChild;

export interface CheckOptions {
  root: string;
  spawn?: SpawnCheck;
  /** Adds a Ctrl+C listener and gives back the function that removes it. */
  onInterrupt?: (listener: () => void) => () => void;
  /** How long an interrupted child may take to close by itself. */
  graceMs?: number;
}

function onSigint(listener: () => void): () => void {
  process.on('SIGINT', listener);
  return () => {
    process.off('SIGINT', listener);
  };
}

export function checkProcess(options: CheckOptions): CheckPort {
  const { root, spawn = nodeSpawn, onInterrupt = onSigint, graceMs = 3000 } = options;
  return () =>
    new Promise((resolve) => {
      let interrupted = false;
      let child: CheckChild | undefined;
      let timer: ReturnType<typeof setTimeout> | undefined;

      // Before the start, so no Ctrl+C is missed. The terminal signals the child as well.
      const stopListening = onInterrupt(() => {
        interrupted = true;
        timer ??= setTimeout(() => child?.kill(), graceMs);
      });
      // Windows and Linux report a stopped program differently, so an interrupt wins over any code.
      const finish = (passed: boolean): void => {
        clearTimeout(timer);
        stopListening();
        resolve(interrupted ? 'interrupted' : passed ? 'passed' : 'failed');
      };

      try {
        child = spawn(process.execPath, ['run', 'check'], {
          cwd: root,
          shell: false,
          stdio: 'inherit',
        });
      } catch {
        finish(false);
        return;
      }
      child.once('close', (code) => {
        finish(code === 0);
      });
      child.once('error', () => {
        finish(false);
      });
    });
}
