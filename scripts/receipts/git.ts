/**
 * The receipts command's only access to git: two local, read-only git
 * commands. This file is the one exception to the receipts command's
 * process ban (eslint.config.ts allows it by name); it never uses the network.
 */

export interface GitReader {
  /** The checked-out commit, or undefined when there is no git repository. */
  head(): string | undefined;
  /** True when `git status --porcelain -- <path>` lists the file. */
  isDirty(path: string): boolean;
}

function git(args: string[]): { ok: boolean; stdout: string; stderr: string } {
  const result = Bun.spawnSync(['git', ...args], {
    stdin: 'ignore',
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return {
    ok: result.exitCode === 0,
    stdout: result.stdout.toString(),
    stderr: result.stderr.toString(),
  };
}

export const localGit: GitReader = {
  head() {
    const result = git(['rev-parse', 'HEAD']);
    const commit = result.stdout.trim();
    return result.ok && commit !== '' ? commit : undefined;
  },
  isDirty(path) {
    const result = git(['status', '--porcelain', '--', path]);
    if (!result.ok) {
      throw new Error(`git status failed for ${path}: ${result.stderr.trim()}`);
    }
    return result.stdout.trim() !== '';
  },
};
