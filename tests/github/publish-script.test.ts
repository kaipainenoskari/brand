import { afterEach, describe, expect, it, vi } from 'vitest';
import { main, pickPublishEnv, type PublishDeps } from '../../scripts/github/publish.ts';
import type { GitHubClient } from '../../src/lib/github/client.ts';
import { TERMS_PATH } from '../../src/lib/writing/paths.ts';
import { createFakeClient, freshState } from './fake-client.ts';
import { brandPath, writingRoot } from './fixtures.ts';

const FAKE_TOKEN = 'zz-fake-entry-script-token-0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d';
const SUMMARY = 'injected/summary.md';
const BASE_ENV = {
  GITHUB_ACTIONS: 'true',
  GITHUB_REF: 'refs/heads/main',
  GITHUB_REPOSITORY: 'example-person/brand',
  GITHUB_SHA: 'abcdef1234567890abcdef1234567890abcdef12',
  GITHUB_STEP_SUMMARY: SUMMARY,
  PROFILE_TOKEN: FAKE_TOKEN,
};

afterEach(() => {
  vi.unstubAllEnvs();
});

function harness(
  overrides: Partial<PublishDeps> = {},
  env: Record<string, string | undefined> = BASE_ENV,
) {
  const log: string[] = [];
  const error: string[] = [];
  const appended: { path: string; text: string }[] = [];
  const fake = createFakeClient(freshState());
  const connect = vi.fn((): GitHubClient | undefined => fake.client);
  const deps: PublishDeps = {
    env: { ...env },
    inputs: { root: writingRoot('full'), brandPath: brandPath('full'), termsFile: TERMS_PATH },
    out: { log: (line) => log.push(line), error: (line) => error.push(line) },
    appendFile: (path, text) => {
      appended.push({ path, text });
      return Promise.resolve();
    },
    connect,
    gitHead: () => undefined,
    ...overrides,
  };
  return { deps, log, error, appended, connect, fake };
}

describe('publish script (BR6.5, NFR5.14, NFR5.15)', () => {
  it('prints an updated run on standard output, appends the summary and exits 0', async () => {
    const h = harness();
    expect(await main(h.deps)).toBe(0);
    expect(h.log).toEqual([
      'Profile updated: README changed, name unchanged, bio changed, website unchanged',
      'README commit: Update profile from brand@abcdef1',
    ]);
    expect(h.error).toEqual([]);
    expect(h.appended).toHaveLength(1);
    expect(h.appended[0]?.path).toBe(SUMMARY);
    expect(h.appended[0]?.text.startsWith('## GitHub profile publish\n\n')).toBe(true);
    expect(h.appended[0]?.text).toContain('README commit: Update profile from brand@abcdef1');
    expect(h.connect).toHaveBeenCalledTimes(1);
  });

  it('writes to the summary path only, and never the token', async () => {
    const h = harness();
    await main(h.deps);
    await main(h.deps);
    expect(h.appended.length).toBeGreaterThan(1);
    for (const { path, text } of h.appended) {
      expect(path).toBe(SUMMARY);
      expect(text).not.toContain(FAKE_TOKEN);
    }
    expect([...h.log, ...h.error].join('\n')).not.toContain(FAKE_TOKEN);
  });

  it('stops outside Actions without connecting, even with a token', async () => {
    const env: Record<string, string | undefined> = { ...BASE_ENV };
    delete env.GITHUB_ACTIONS;
    const h = harness({}, env);
    expect(await main(h.deps)).toBe(1);
    expect(h.error).toEqual([
      'Stopped before any change: publish runs only in the profile workflow on GitHub Actions; use bun run profile to preview',
    ]);
    expect(h.connect).not.toHaveBeenCalled();
    expect(h.appended[0]?.text).toContain('Stopped before any change: publish runs only');
  });

  it('stops with nothing changed when no build commit is found, before connecting (findings 1 and 4)', async () => {
    const env: Record<string, string | undefined> = { ...BASE_ENV };
    delete env.GITHUB_SHA;
    const h = harness({}, env);
    expect(await main(h.deps)).toBe(1);
    expect(h.error).toEqual([
      'Stopped before any change: the build commit is unknown: neither VERCEL_GIT_COMMIT_SHA, GITHUB_SHA nor git rev-parse HEAD gave a commit',
    ]);
    expect(h.log).toEqual([]);
    expect(h.connect).not.toHaveBeenCalled();
    expect(h.fake.calls).toEqual([]);
    expect(h.appended[0]?.text).toContain('the build commit is unknown');
  });

  it('works out the commit before connecting and uses the checked-out commit last', async () => {
    const env: Record<string, string | undefined> = { ...BASE_ENV };
    delete env.GITHUB_SHA;
    const order: string[] = [];
    const h = harness({
      gitHead: () => {
        order.push('commit');
        return '0123456789abcdef0123456789abcdef01234567\n';
      },
    });
    h.deps.env = env;
    const fake = h.fake;
    h.deps.connect = () => {
      order.push('connect');
      return fake.client;
    };
    expect(await main(h.deps)).toBe(0);
    expect(order).toEqual(['commit', 'connect']);
    expect(h.log[1]).toBe('README commit: Update profile from brand@0123456');
  });

  it('prefers VERCEL_GIT_COMMIT_SHA over GITHUB_SHA', async () => {
    const h = harness({}, { ...BASE_ENV, VERCEL_GIT_COMMIT_SHA: 'fedcba9876543210' });
    expect(await main(h.deps)).toBe(0);
    expect(h.log[1]).toBe('README commit: Update profile from brand@fedcba9');
  });

  it('appends nothing without GITHUB_STEP_SUMMARY', async () => {
    const env: Record<string, string | undefined> = { ...BASE_ENV };
    delete env.GITHUB_STEP_SUMMARY;
    const h = harness({}, env);
    expect(await main(h.deps)).toBe(0);
    expect(h.log.length).toBeGreaterThan(0);
    expect(h.appended).toEqual([]);
  });

  it('prints and appends a loader failure, then exits 1', async () => {
    const h = harness();
    h.deps.inputs = { ...h.deps.inputs, brandPath: brandPath('invalid') };
    expect(await main(h.deps)).toBe(1);
    expect(h.error.some((line) => line.includes('profile.shortBio'))).toBe(true);
    expect(h.appended[0]?.text).toContain('profile.shortBio');
    expect(h.connect).not.toHaveBeenCalled();
  });

  it('prints only the name of an unexpected exception', async () => {
    const h = harness({
      connect: () => {
        throw new TypeError(`secret detail ${FAKE_TOKEN}`);
      },
    });
    expect(await main(h.deps)).toBe(1);
    expect(h.error).toEqual(['profile: unexpected error (TypeError)']);
    expect(JSON.stringify(h.appended)).not.toContain(FAKE_TOKEN);
  });

  it('reports a failed summary append and keeps the exit code', async () => {
    const h = harness({
      appendFile: () => Promise.reject(Object.assign(new Error('no space'), { code: 'ENOSPC' })),
    });
    expect(await main(h.deps)).toBe(0);
    expect(h.error).toEqual(['profile: cannot write the summary page: ENOSPC']);
  });

  it('names the error when a failed append has no code', async () => {
    const h = harness({ appendFile: () => Promise.reject(new RangeError('bad')) });
    expect(await main(h.deps)).toBe(0);
    expect(h.error).toEqual(['profile: cannot write the summary page: RangeError']);
  });
});

describe('pickPublishEnv', () => {
  it('copies the five named keys and never PROFILE_TOKEN', () => {
    const picked = pickPublishEnv({ ...BASE_ENV, VERCEL_GIT_COMMIT_SHA: 'v', OTHER: 'o' });
    expect(picked).toEqual({
      GITHUB_ACTIONS: 'true',
      GITHUB_REF: 'refs/heads/main',
      GITHUB_REPOSITORY: 'example-person/brand',
      GITHUB_SHA: BASE_ENV.GITHUB_SHA,
      VERCEL_GIT_COMMIT_SHA: 'v',
    });
    expect(JSON.stringify(picked)).not.toContain(FAKE_TOKEN);
  });

  it('uses only the injected values when the ambient env differs', async () => {
    vi.stubEnv('GITHUB_ACTIONS', 'false');
    vi.stubEnv('GITHUB_REF', 'refs/heads/ambient');
    vi.stubEnv('GITHUB_SHA', '9999999999999999');
    vi.stubEnv('GITHUB_STEP_SUMMARY', 'ambient/summary.md');
    const h = harness();
    expect(await main(h.deps)).toBe(0);
    expect(h.log[1]).toBe('README commit: Update profile from brand@abcdef1');
    expect(h.appended.map((entry) => entry.path)).toEqual([SUMMARY]);
  });
});
