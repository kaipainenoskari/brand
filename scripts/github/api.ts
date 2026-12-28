import { z } from 'zod';
import {
  GitHubError,
  shapeMessage,
  type FieldName,
  type GitHubClient,
  type Operation,
  type RemoteReadme,
  type RemoteUser,
  type RepoRef,
  type StoredFields,
} from '../../src/lib/github/client.ts';

/**
 * The GitHub adapter (u7 security-design "The adapter's requests"). The only
 * module in U7 that calls `fetch` or holds the token. The token and the
 * push-check credential live in one closure and are never properties of the
 * client, arguments of other exports, or parts of any error.
 */

export const ORIGINS = { api: 'https://api.github.com', git: 'https://github.com' } as const;
export const USER_AGENT = 'brand-profile-publish';
export const API_VERSION = '2022-11-28';
export const TIMEOUT_MS = 30_000;

type OriginKey = keyof typeof ORIGINS;
type Method = 'GET' | 'PATCH' | 'PUT';

const userSchema = z.object({
  login: z.string().min(1),
  id: z.number().int().positive(),
  name: z.string().nullable(),
  bio: z.string().nullable(),
  blog: z.string().nullable(),
});
const repositorySchema = z.object({ default_branch: z.string().min(1) });
const contentsSchema = z.object({
  type: z.literal('file'),
  sha: z.string().regex(/^[0-9a-f]{40}$/),
  content: z.string().optional(),
  encoding: z.string().optional(),
});
const putSchema = z.object({ commit: z.object({ sha: z.string().min(1) }) });
const errorSchema = z.object({ message: z.string().optional() });

/**
 * Reads and trims PROFILE_TOKEN, removes it from `env` so no later child
 * process inherits it, and gives the client; undefined when it is blank.
 */
export function connectFromEnv(env: Record<string, string | undefined>): GitHubClient | undefined {
  const token = env.PROFILE_TOKEN?.trim() ?? '';
  delete env.PROFILE_TOKEN;
  return token === '' ? undefined : createGitHubClient(token);
}

export function createGitHubClient(rawToken: string): GitHubClient {
  const token = rawToken.trim();
  const credential = Buffer.from(`x-access-token:${token}`).toString('base64');
  const secrets = [rawToken, token, credential]
    .filter((value) => value !== '')
    .sort((left, right) => right.length - left.length);

  function redact(text: string): string {
    let result = text;
    for (const secret of secrets) {
      result = result.split(secret).join('***');
    }
    return result;
  }

  function fail(operation: Operation, status: number | null, message: string): GitHubError {
    return new GitHubError(operation, status, redact(shapeMessage(redact(message))));
  }

  function isTimeout(error: unknown): boolean {
    return error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
  }

  interface Answer {
    status: number;
    statusText: string;
    body: string;
  }

  /** The only `fetch` call in U7: one request, no retry, no redirect followed. */
  async function request(
    origin: OriginKey,
    path: string,
    method: Method,
    auth: 'bearer' | 'basic',
    operation: Operation,
    body?: unknown,
  ): Promise<Answer> {
    if (!path.startsWith('/') || path.startsWith('//')) {
      throw fail(operation, null, 'refused a request path');
    }
    const url = `${ORIGINS[origin]}${path}`;
    if (new URL(url).origin !== ORIGINS[origin]) {
      throw fail(operation, null, 'refused a request path');
    }
    const headers: Record<string, string> = { 'User-Agent': USER_AGENT };
    if (origin === 'api') {
      headers.Accept = 'application/vnd.github+json';
      headers['X-GitHub-Api-Version'] = API_VERSION;
    }
    headers.Authorization = auth === 'basic' ? `Basic ${credential}` : `Bearer ${token}`;
    if (method !== 'GET') {
      headers['Content-Type'] = 'application/json';
    }
    const init: RequestInit = {
      method,
      headers,
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    };
    if (body !== undefined) {
      init.body = JSON.stringify(body);
    }
    try {
      const response = await fetch(url, init);
      if (response.type === 'opaqueredirect' || (response.status >= 300 && response.status < 400)) {
        await response.body?.cancel();
        throw fail(
          operation,
          response.status === 0 ? null : response.status,
          'redirect not followed',
        );
      }
      if (auth === 'basic') {
        await response.body?.cancel();
        return { status: response.status, statusText: response.statusText, body: '' };
      }
      const text = await response.text();
      return { status: response.status, statusText: response.statusText, body: text };
    } catch (error) {
      if (error instanceof GitHubError) {
        throw error;
      }
      throw fail(operation, null, isTimeout(error) ? 'timed out after 30 s' : 'network error');
    }
  }

  function parse<T>(answer: Answer, schema: z.ZodType<T>, operation: Operation): T {
    let json: unknown;
    try {
      json = JSON.parse(answer.body);
    } catch {
      throw fail(operation, answer.status, 'unexpected answer');
    }
    const result = schema.safeParse(json);
    if (!result.success) {
      throw fail(operation, answer.status, 'unexpected answer');
    }
    return result.data;
  }

  /** A non-2xx answer: GitHub's `message`, else the status text. */
  function answerError(answer: Answer, operation: Operation): GitHubError {
    let message = answer.statusText;
    try {
      const parsed = errorSchema.safeParse(JSON.parse(answer.body));
      if (parsed.success && parsed.data.message !== undefined) {
        message = parsed.data.message;
      }
    } catch {
      // Not JSON: the status text stands.
    }
    return fail(operation, answer.status, message);
  }

  async function call<T>(
    operation: Operation,
    schema: z.ZodType<T>,
    path: string,
    method: Method,
    body?: unknown,
  ): Promise<T> {
    const answer = await request('api', path, method, 'bearer', operation, body);
    if (answer.status < 200 || answer.status >= 300) {
      throw answerError(answer, operation);
    }
    return parse(answer, schema, operation);
  }

  const repoPath = (repo: RepoRef) =>
    `/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}`;

  function toStored(user: z.infer<typeof userSchema>): StoredFields {
    return { name: user.name, bio: user.bio, website: user.blog };
  }

  const client: GitHubClient = {
    async getUser(): Promise<RemoteUser> {
      const user = await call('user read', userSchema, '/user', 'GET');
      return { login: user.login, id: user.id, ...toStored(user) };
    },

    async getRepository(repo) {
      const answer = await call('repository read', repositorySchema, repoPath(repo), 'GET');
      return { defaultBranch: answer.default_branch };
    },

    async canPush(repo) {
      const path = `/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}.git/info/refs?service=git-receive-pack`;
      const answer = await request('git', path, 'GET', 'basic', 'push check');
      if (answer.status === 200) {
        return true;
      }
      if (answer.status === 401 || answer.status === 403 || answer.status === 404) {
        return false;
      }
      throw fail('push check', answer.status, answer.statusText);
    },

    async getReadme(repo, branch, purpose): Promise<RemoteReadme | undefined> {
      const operation = purpose === 'read' ? 'README read' : 'README re-read';
      const path = `${repoPath(repo)}/contents/README.md?ref=${encodeURIComponent(branch)}`;
      const answer = await request('api', path, 'GET', 'bearer', operation);
      if (answer.status === 404) {
        return undefined;
      }
      if (answer.status < 200 || answer.status >= 300) {
        throw answerError(answer, operation);
      }
      const file = parse(answer, contentsSchema, operation);
      const bytes =
        file.encoding === 'base64' && file.content !== undefined
          ? new Uint8Array(Buffer.from(file.content, 'base64'))
          : undefined;
      return { sha: file.sha, bytes };
    },

    async putReadme(repo, write) {
      const body: Record<string, unknown> = {
        message: write.message,
        content: Buffer.from(write.text, 'utf8').toString('base64'),
        branch: write.branch,
        author: write.author,
        committer: write.author,
      };
      if (write.sha !== undefined) {
        body.sha = write.sha;
      }
      await call('README write', putSchema, `${repoPath(repo)}/contents/README.md`, 'PUT', body);
    },

    async updateProfile(changes, purpose) {
      const operation = purpose === 'probe' ? 'profile probe' : 'profile update';
      const body: Record<string, string> = {};
      const keys: [FieldName, string][] = [
        ['name', 'name'],
        ['bio', 'bio'],
        ['website', 'blog'],
      ];
      for (const [field, key] of keys) {
        const value = changes[field];
        if (value !== undefined) {
          body[key] = value;
        }
      }
      return toStored(await call(operation, userSchema, '/user', 'PATCH', body));
    },
  };
  return client;
}
