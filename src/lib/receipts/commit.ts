import { execFileSync } from 'node:child_process';

export type BuildEnv = Readonly<Record<string, string | undefined>>;
export type GitHeadReader = () => string | undefined;

/** Reads the checked-out commit with `git rev-parse HEAD`; undefined when git or the repo is missing. */
export const readGitHead: GitHeadReader = () => {
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return undefined;
  }
};

/**
 * Works out the build commit (functional-spec W2 step 4), taking the first
 * that is set: `VERCEL_GIT_COMMIT_SHA` (Vercel), then `GITHUB_SHA` (GitHub
 * Actions), then the checked-out commit. Stops the build when none is available.
 */
export function resolveBuildCommit(env: BuildEnv, gitHead: GitHeadReader = readGitHead): string {
  for (const name of ['VERCEL_GIT_COMMIT_SHA', 'GITHUB_SHA'] as const) {
    const value = env[name]?.trim();
    if (value) {
      return value;
    }
  }
  const head = gitHead()?.trim();
  if (head) {
    return head;
  }
  throw new Error(
    'Build commit unknown: neither VERCEL_GIT_COMMIT_SHA, GITHUB_SHA nor `git rev-parse HEAD` gave a commit',
  );
}
