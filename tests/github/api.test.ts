import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  API_VERSION,
  ORIGINS,
  TIMEOUT_MS,
  USER_AGENT,
  connectFromEnv,
  createGitHubClient,
} from '../../scripts/github/api.ts';
import { GitHubError, type GitHubClient } from '../../src/lib/github/client.ts';
import { publish } from '../../src/lib/github/publish.ts';
import { render } from '../../src/lib/github/render.ts';
import { loadBrand, loadWritingFixture } from './fixtures.ts';

const TOKEN = 'zz-fake-adapter-token-1b2c3d4e5f60718293a4b5c6d7e8f9012345';
const CREDENTIAL = Buffer.from(`x-access-token:${TOKEN}`).toString('base64');
const H = 'example-person';
const REPO = { owner: H, name: H };
const SHA = 'c'.repeat(40);
const USER = {
  login: H,
  id: 4242,
  name: 'Example Person',
  bio: null,
  blog: 'https://example.test/',
};

interface Recorded {
  url: string;
  init: RequestInit;
}

type Answer = Response | Error | (() => Response | Error);

function json(body: unknown, status = 200, statusText = 'OK'): Response {
  return new Response(JSON.stringify(body), {
    status,
    statusText,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** Stubs `fetch` with answers given in order; records every request. */
function stubFetch(...answers: Answer[]): Recorded[] {
  const calls: Recorded[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string | URL, init: RequestInit = {}) => {
      calls.push({ url: String(url), init });
      const next = answers[Math.min(calls.length - 1, answers.length - 1)];
      const answer = typeof next === 'function' ? next() : next;
      return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer);
    }),
  );
  return calls;
}

function headersOf(call: Recorded | undefined): Record<string, string> {
  return (call?.init.headers ?? {}) as Record<string, string>;
}

async function failureOf(promise: Promise<unknown>): Promise<GitHubError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof GitHubError) {
      return error;
    }
    throw error;
  }
  throw new Error('expected a GitHubError');
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('api: requests (NFR5.19 to NFR5.21)', () => {
  it('has the fixed constants', () => {
    expect(ORIGINS).toEqual({ api: 'https://api.github.com', git: 'https://github.com' });
    expect(USER_AGENT).toBe('brand-profile-publish');
    expect(API_VERSION).toBe('2022-11-28');
    expect(TIMEOUT_MS).toBe(30_000);
  });

  it('makes the eight request kinds with the right method, URL and headers', async () => {
    const calls = stubFetch(
      json(USER),
      json({ default_branch: 'main' }),
      new Response('', { status: 200 }),
      json(USER),
      json({ type: 'file', sha: SHA, content: 'aGk=', encoding: 'base64' }),
      json({ commit: { sha: 'abc' } }, 201),
      json({ type: 'file', sha: SHA, content: 'aGk=', encoding: 'base64' }),
      json({ ...USER, bio: 'New bio' }),
    );
    const client = createGitHubClient(TOKEN);
    await client.getUser();
    await client.getRepository(REPO);
    expect(await client.canPush(REPO)).toBe(true);
    await client.updateProfile({ name: 'Example Person' }, 'probe');
    await client.getReadme(REPO, 'main', 'read');
    await client.putReadme(REPO, {
      branch: 'main',
      message: 'Update profile from brand@abcdef1',
      text: 'hi',
      sha: SHA,
      author: { name: H, email: `4242+${H}@users.noreply.github.com` },
    });
    await client.getReadme(REPO, 'main', 're-read');
    expect(await client.updateProfile({ bio: 'New bio' }, 'update')).toEqual({
      name: 'Example Person',
      bio: 'New bio',
      website: 'https://example.test/',
    });

    expect(calls.map((call) => [call.init.method, call.url])).toEqual([
      ['GET', 'https://api.github.com/user'],
      ['GET', `https://api.github.com/repos/${H}/${H}`],
      ['GET', `https://github.com/${H}/${H}.git/info/refs?service=git-receive-pack`],
      ['PATCH', 'https://api.github.com/user'],
      ['GET', `https://api.github.com/repos/${H}/${H}/contents/README.md?ref=main`],
      ['PUT', `https://api.github.com/repos/${H}/${H}/contents/README.md`],
      ['GET', `https://api.github.com/repos/${H}/${H}/contents/README.md?ref=main`],
      ['PATCH', 'https://api.github.com/user'],
    ]);
    for (const [index, call] of calls.entries()) {
      const headers = headersOf(call);
      const isPush = index === 2;
      expect(call.init.redirect).toBe('manual');
      expect(call.init.signal).toBeInstanceOf(AbortSignal);
      expect(headers['User-Agent']).toBe(USER_AGENT);
      expect(headers.Authorization).toBe(isPush ? `Basic ${CREDENTIAL}` : `Bearer ${TOKEN}`);
      expect(headers.Accept).toBe(isPush ? undefined : 'application/vnd.github+json');
      expect(headers['X-GitHub-Api-Version']).toBe(isPush ? undefined : '2022-11-28');
      const hasBody = call.init.method !== 'GET';
      expect(headers['Content-Type']).toBe(hasBody ? 'application/json' : undefined);
      expect(call.init.body === undefined).toBe(!hasBody);
    }
  });

  it('sends the UTF-8 README as Base64 with the sha, the author and the committer', async () => {
    const calls = stubFetch(json({ commit: { sha: 'abc' } }, 200));
    const text = 'Name · line — dash\n';
    const author = { name: H, email: `4242+${H}@users.noreply.github.com` };
    await createGitHubClient(TOKEN).putReadme(REPO, {
      branch: 'main',
      message: 'Update profile from brand@abcdef1',
      text,
      sha: SHA,
      author,
    });
    const body = JSON.parse(String(calls[0]?.init.body)) as Record<string, unknown>;
    expect(Buffer.from(String(body.content), 'base64').toString('utf8')).toBe(text);
    expect(body).toMatchObject({ sha: SHA, branch: 'main', author, committer: author });
  });

  it('sends no sha when creating', async () => {
    const calls = stubFetch(json({ commit: { sha: 'abc' } }, 201));
    await createGitHubClient(TOKEN).putReadme(REPO, {
      branch: 'main',
      message: 'm',
      text: 't',
      sha: undefined,
      author: { name: H, email: 'x' },
    });
    expect(JSON.parse(String(calls[0]?.init.body))).not.toHaveProperty('sha');
  });

  it('builds the PATCH body key by key, website as blog, and nothing else', async () => {
    const calls = stubFetch(json(USER));
    await createGitHubClient(TOKEN).updateProfile(
      { name: 'N', bio: 'B', website: 'https://w.test/' },
      'update',
    );
    expect(JSON.parse(String(calls[0]?.init.body))).toEqual({
      name: 'N',
      bio: 'B',
      blog: 'https://w.test/',
    });
  });

  it('decodes the README content and keeps the sha', async () => {
    // GitHub wraps the Base64 of 'hihi' over lines.
    stubFetch(json({ type: 'file', sha: SHA, content: 'aGlo\naQ==\n', encoding: 'base64' }));
    const readme = await createGitHubClient(TOKEN).getReadme(REPO, 'main', 'read');
    expect(readme?.sha).toBe(SHA);
    expect(new TextDecoder().decode(readme?.bytes)).toBe('hihi');
  });

  it('gives undefined for a README 404, and bytes undefined for encoding none', async () => {
    stubFetch(
      json({ message: 'Not Found' }, 404),
      json({ type: 'file', sha: SHA, encoding: 'none' }),
    );
    const client = createGitHubClient(TOKEN);
    expect(await client.getReadme(REPO, 'main', 'read')).toBeUndefined();
    expect(await client.getReadme(REPO, 'main', 'read')).toEqual({ sha: SHA, bytes: undefined });
  });

  it('works end to end through publish() with every URL on one of the two origins', async () => {
    let readme: string | undefined;
    const calls: Recorded[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string, init: RequestInit) => {
        calls.push({ url, init });
        if (url.startsWith(ORIGINS.git)) {
          return Promise.resolve(new Response('', { status: 200 }));
        }
        if (url.includes('/contents/')) {
          if (init.method === 'PUT') {
            readme = String((JSON.parse(String(init.body)) as { content: string }).content);
            return Promise.resolve(json({ commit: { sha: 'abc' } }, 201));
          }
          return Promise.resolve(
            readme === undefined
              ? json({ message: 'Not Found' }, 404)
              : json({ type: 'file', sha: SHA, content: readme, encoding: 'base64' }),
          );
        }
        if (url.endsWith('/user')) {
          const sent = init.body === undefined ? {} : (JSON.parse(String(init.body)) as object);
          return Promise.resolve(json({ ...USER, ...sent }));
        }
        return Promise.resolve(json({ default_branch: 'main' }));
      }),
    );
    const result = render(await loadBrand('full'), await loadWritingFixture('full'));
    const env = {
      GITHUB_ACTIONS: 'true',
      GITHUB_REF: 'refs/heads/main',
      GITHUB_REPOSITORY: `${H}/brand`,
      GITHUB_SHA: 'abcdef1234567890',
    };
    const report = await publish(result, H, env, () => createGitHubClient(TOKEN), 'abcdef1');
    expect(report.outcome).toBe('updated');
    expect(calls).toHaveLength(7);
    for (const call of calls) {
      expect(call.url.startsWith(`${ORIGINS.api}/`) || call.url.startsWith(`${ORIGINS.git}/`)).toBe(
        true,
      );
    }
  });
});

describe('api: the push check (BR4.4)', () => {
  it.each([
    [200, true],
    [401, false],
    [403, false],
    [404, false],
  ])('maps %d to %s', async (status, expected) => {
    stubFetch(new Response('', { status }));
    expect(await createGitHubClient(TOKEN).canPush(REPO)).toBe(expected);
  });

  it('turns a 500 into a GitHubError', async () => {
    stubFetch(new Response('', { status: 500, statusText: 'Internal Server Error' }));
    const error = await failureOf(createGitHubClient(TOKEN).canPush(REPO));
    expect([error.operation, error.status, error.message]).toEqual([
      'push check',
      500,
      'Internal Server Error',
    ]);
  });

  it('turns a network error into a GitHubError', async () => {
    stubFetch(new TypeError('fetch failed'));
    const error = await failureOf(createGitHubClient(TOKEN).canPush(REPO));
    expect([error.status, error.message]).toEqual([null, 'network error']);
  });
});

describe('api: failures (NFR5.19, NFR5.21 to NFR5.24)', () => {
  it('makes one request for a 301 and fails', async () => {
    const calls = stubFetch(
      new Response('', { status: 301, headers: { Location: 'https://elsewhere.test/' } }),
    );
    const error = await failureOf(createGitHubClient(TOKEN).getUser());
    expect(calls).toHaveLength(1);
    expect([error.operation, error.status, error.message]).toEqual([
      'user read',
      301,
      'redirect not followed',
    ]);
  });

  it('turns a TimeoutError into "timed out after 30 s"', async () => {
    stubFetch(new DOMException('The operation timed out.', 'TimeoutError'));
    const error = await failureOf(createGitHubClient(TOKEN).getUser());
    expect([error.status, error.message]).toEqual([null, 'timed out after 30 s']);
  });

  it('makes exactly one request for a 500', async () => {
    const calls = stubFetch(json({ message: 'Server Error' }, 500));
    const error = await failureOf(createGitHubClient(TOKEN).getUser());
    expect(calls).toHaveLength(1);
    expect(error.message).toBe('Server Error');
  });

  it('uses the status text for an answer without a body', async () => {
    stubFetch(new Response(null, { status: 502, statusText: 'Bad Gateway' }));
    expect((await failureOf(createGitHubClient(TOKEN).getUser())).message).toBe('Bad Gateway');
  });

  it.each([
    [
      'a user without login',
      () => createGitHubClient(TOKEN).getUser(),
      json({ ...USER, login: undefined }),
    ],
    ['an id as text', () => createGitHubClient(TOKEN).getUser(), json({ ...USER, id: '4242' })],
    [
      'a repository without default_branch',
      () => createGitHubClient(TOKEN).getRepository(REPO),
      json({ name: H }),
    ],
    [
      'a README without sha',
      () => createGitHubClient(TOKEN).getReadme(REPO, 'main', 'read'),
      json({ type: 'file', content: '' }),
    ],
    [
      'a README of type dir',
      () => createGitHubClient(TOKEN).getReadme(REPO, 'main', 'read'),
      json({ type: 'dir', sha: SHA }),
    ],
    [
      'a body that is not JSON',
      () => createGitHubClient(TOKEN).getUser(),
      new Response('<html>', { status: 200 }),
    ],
  ] as [string, () => Promise<unknown>, Response][])(
    'gives "unexpected answer" for %s',
    async (_name, act, answer) => {
      stubFetch(answer);
      const error = await failureOf(act());
      expect([error.status, error.message]).toEqual([200, 'unexpected answer']);
    },
  );

  it('redacts the token and the credential in an answer message', async () => {
    stubFetch(json({ message: `bad token ${TOKEN} and ${CREDENTIAL} and  ${TOKEN}` }, 401));
    const error = await failureOf(createGitHubClient(TOKEN).getUser());
    expect(error.message).toBe('bad token *** and *** and ***');
  });

  it('redacts a token given with spaces around it', async () => {
    stubFetch(json({ message: `echo ${TOKEN}` }, 401));
    const error = await failureOf(createGitHubClient(`  ${TOKEN}\n`).getUser());
    expect(error.message).toBe('echo ***');
  });

  it('shapes a long multi-line message to one line of at most 200 characters', async () => {
    stubFetch(json({ message: `${'line\n'.repeat(100)}\tx\u0000y${'z'.repeat(500)}` }, 422));
    const error = await failureOf(createGitHubClient(TOKEN).getUser());
    expect(error.message.length).toBeLessThanOrEqual(200);
    // eslint-disable-next-line no-control-regex
    expect(error.message).not.toMatch(/[\u0000-\u001f]/);
  });

  it('reports a rejection holding the URL as exactly "network error"', async () => {
    stubFetch(new Error('connect ECONNREFUSED https://api.github.com/user'));
    const error = await failureOf(createGitHubClient(TOKEN).getUser());
    expect(error.message).toBe('network error');
  });

  it('refuses a path starting with // before fetch', async () => {
    const calls = stubFetch(new Response('', { status: 200 }));
    const error = await failureOf(createGitHubClient(TOKEN).canPush({ owner: '', name: '' }));
    expect(error.status).toBeNull();
    expect(calls).toHaveLength(0);
  });

  it('fails a README write with GitHub message and status', async () => {
    stubFetch(json({ message: `README.md does not match ${SHA}` }, 409, 'Conflict'));
    const error = await failureOf(
      createGitHubClient(TOKEN).putReadme(REPO, {
        branch: 'main',
        message: 'm',
        text: 't',
        sha: SHA,
        author: { name: H, email: 'x' },
      }),
    );
    expect([error.operation, error.status, error.message]).toEqual([
      'README write',
      409,
      `README.md does not match ${SHA}`,
    ]);
  });

  it('names the re-read operation on a failed re-read', async () => {
    stubFetch(json({}, 500, 'Server Error'));
    const error = await failureOf(createGitHubClient(TOKEN).getReadme(REPO, 'main', 're-read'));
    expect([error.operation, error.message]).toEqual(['README re-read', 'Server Error']);
  });
});

describe('api: the token closure (NFR5.14)', () => {
  function exposed(client: GitHubClient): string {
    return [Object.keys(client).join(','), JSON.stringify(client), String(client)].join('\n');
  }

  it('keeps the token and the credential out of the client object', () => {
    const text = exposed(createGitHubClient(TOKEN));
    expect(text).not.toContain(TOKEN);
    expect(text).not.toContain(CREDENTIAL);
  });

  it('removes PROFILE_TOKEN from the env it is given', () => {
    const env: Record<string, string | undefined> = { PROFILE_TOKEN: TOKEN, OTHER: 'x' };
    expect(connectFromEnv(env)).toBeDefined();
    expect(env).toEqual({ OTHER: 'x' });
  });

  it('gives undefined for a blank or missing token', () => {
    const blank: Record<string, string | undefined> = { PROFILE_TOKEN: '   ' };
    expect(connectFromEnv(blank)).toBeUndefined();
    expect('PROFILE_TOKEN' in blank).toBe(false);
    expect(connectFromEnv({})).toBeUndefined();
  });
});
