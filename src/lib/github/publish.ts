import {
  GitHubError,
  type FieldName,
  type GitHubClient,
  type RemoteReadme,
  type RemoteUser,
  type RepoRef,
  type StoredFields,
} from './client.ts';
import { planFields, planReadme, storedMismatches } from './compare.ts';
import {
  NOTHING_CHANGED_LINE,
  commitLine,
  commitMessage,
  fieldsFailedReadmeChanged,
  fieldsFailedReadmeUnchanged,
  fieldsOutcomeUnknown,
  githubDown,
  noToken,
  notInActions,
  notMain,
  nothingChanged,
  outcomeUnknown,
  probeChanged,
  problemLine,
  profileDenied,
  pushDenied,
  readmeFailed,
  refused,
  repoUnreadable,
  stopped,
  storedDiffers,
  tokenRefused,
  updated,
  wrongAccount,
} from './copy.ts';
import type { RenderResult } from './render.ts';
import {
  exitCodeFor,
  formatError,
  type FieldState,
  type PublishOutcome,
  type PublishReport,
  type ReadmeState,
} from './report.ts';

/**
 * The publish run (u7 BR3.3, BR4 to BR6). Pure apart from the GitHubClient
 * it is handed: it reads no file, environment variable, clock, process or
 * network of its own, and it never sees the token. `connect` is called only
 * after the problems, Actions and branch checks pass. The entry script works
 * out the build commit before calling it and hands in the short commit as a
 * plain value (code review finding 1 and 4).
 */

/**
 * The five non-secret variables the entry script picks; never the token.
 * publish reads the Actions, branch and repository ones; the two commit ones
 * are for the entry script's commit lookup.
 */
export interface PublishEnv {
  GITHUB_ACTIONS?: string;
  GITHUB_REF?: string;
  GITHUB_REPOSITORY?: string;
  GITHUB_SHA?: string;
  VERCEL_GIT_COMMIT_SHA?: string;
}

export type Connect = () => GitHubClient | undefined;

export type FailedCheck =
  | 'not-in-actions'
  | 'not-main'
  | 'token-missing'
  | 'token-refused'
  | 'wrong-account'
  | 'repo-unreadable'
  | 'push-denied'
  | 'profile-write-denied'
  | 'github-unavailable';

/** What preflight read, reused by the compare (entities RemoteProfile). */
export interface RemoteProfile {
  login: string;
  userId: number;
  fields: StoredFields;
  repo: RepoRef;
  defaultBranch: string;
}

export interface PreflightResult {
  status: 'ready' | 'stopped';
  failedCheck?: FailedCheck;
  message?: string;
  remote?: RemoteProfile;
}

const FIELD_ORDER: readonly FieldName[] = ['name', 'bio', 'website'];

function stop(failedCheck: FailedCheck, message: string): { result: PreflightResult } {
  return { result: { status: 'stopped', failedCheck, message } };
}

/** null, 3xx, 5xx and 429 mean GitHub did not answer usefully (BR4.7). */
function isUnavailable(status: number | null): boolean {
  return status === null || (status >= 300 && status < 400) || status >= 500 || status === 429;
}

/**
 * Maps a preflight failure with security-design's table: an outage first, then
 * the statuses the check's own rule names, else the generic stop line. A
 * non-GitHub error is a bug and is thrown on.
 */
function preflightFailure(
  error: unknown,
  check: FailedCheck,
  named: Partial<Record<number, string>>,
): { result: PreflightResult } {
  if (!(error instanceof GitHubError)) {
    throw error;
  }
  if (isUnavailable(error.status)) {
    const detail = error.status === null ? error.message : String(error.status);
    return stop('github-unavailable', githubDown(detail));
  }
  const message = named[error.status ?? -1];
  return message === undefined ? stop(check, stopped(formatError(error))) : stop(check, message);
}

function sameStored(left: StoredFields, right: StoredFields): boolean {
  return FIELD_ORDER.every((field) => (left[field] ?? '') === (right[field] ?? ''));
}

/** BR4.1 to BR4.6, in order; the first failure stops with nothing changed. */
export async function preflight(
  env: PublishEnv,
  handle: string,
  connect: Connect,
): Promise<{ result: PreflightResult; client?: GitHubClient }> {
  if (env.GITHUB_ACTIONS !== 'true') {
    return stop('not-in-actions', notInActions());
  }
  if (env.GITHUB_REF !== 'refs/heads/main') {
    return stop('not-main', notMain(env.GITHUB_REF ?? 'unknown'));
  }
  const client = connect();
  if (client === undefined) {
    return stop('token-missing', noToken(env.GITHUB_REPOSITORY ?? 'this repository'));
  }

  let user: RemoteUser;
  try {
    user = await client.getUser();
  } catch (error) {
    return preflightFailure(error, 'token-refused', { 401: tokenRefused() });
  }
  if (user.login.toLowerCase() !== handle.toLowerCase()) {
    return stop('wrong-account', wrongAccount(user.login, handle));
  }

  const repo: RepoRef = { owner: handle, name: handle };
  const repoName = `${handle}/${handle}`;
  let defaultBranch: string;
  try {
    ({ defaultBranch } = await client.getRepository(repo));
  } catch (error) {
    const unreadable = repoUnreadable(repoName);
    return preflightFailure(error, 'repo-unreadable', { 403: unreadable, 404: unreadable });
  }

  let push: boolean;
  try {
    push = await client.canPush(repo);
  } catch (error) {
    return preflightFailure(error, 'push-denied', {});
  }
  if (!push) {
    return stop('push-denied', pushDenied(repoName));
  }

  const read: StoredFields = { name: user.name, bio: user.bio, website: user.website };
  const probe: Partial<Record<FieldName, string>> = {};
  for (const field of FIELD_ORDER) {
    const value = read[field];
    if (value !== null) {
      probe[field] = value;
    }
  }
  if (Object.keys(probe).length === 0) {
    probe.name = '';
  }
  let afterProbe: StoredFields;
  try {
    afterProbe = await client.updateProfile(probe, 'probe');
  } catch (error) {
    const denied = profileDenied();
    return preflightFailure(error, 'profile-write-denied', { 403: denied, 404: denied });
  }
  if (!sameStored(read, afterProbe)) {
    return stop('profile-write-denied', probeChanged());
  }

  return {
    result: {
      status: 'ready',
      remote: { login: user.login, userId: user.id, fields: read, repo, defaultBranch },
    },
    client,
  };
}

function report(
  outcome: PublishOutcome,
  lines: string[],
  readme: ReadmeState,
  fields: Record<FieldName, FieldState>,
  error?: string,
): PublishReport {
  const base = { outcome, readme, fields, lines, exitCode: exitCodeFor(outcome) };
  return error === undefined ? base : { ...base, error };
}

const NOT_TRIED: Record<FieldName, FieldState> = {
  name: 'not-tried',
  bio: 'not-tried',
  website: 'not-tried',
};

function errorText(error: unknown): string {
  if (error instanceof GitHubError) {
    return formatError(error);
  }
  throw error;
}

function sameText(rendered: string, remote: RemoteReadme | undefined): boolean {
  return remote !== undefined && planReadme(rendered, remote) === 'same';
}

/**
 * After a field update with no answer, reads the profile once more: true when
 * GitHub now holds every sent value, false when it does not or the read fails.
 */
async function fieldsConfirmed(
  client: GitHubClient,
  sent: Partial<Record<FieldName, string>>,
): Promise<boolean> {
  let user: RemoteUser;
  try {
    user = await client.getUser();
  } catch (error) {
    if (error instanceof GitHubError) {
      return false;
    }
    throw error;
  }
  const stored: StoredFields = { name: user.name, bio: user.bio, website: user.website };
  return storedMismatches(sent, stored).length === 0;
}

/**
 * Runs the whole publish and gives its report; never throws for a GitHub
 * failure. `shortCommit` is the build commit's first seven characters, used
 * in the README commit message.
 */
export async function publish(
  render: RenderResult,
  handle: string,
  env: PublishEnv,
  connect: Connect,
  shortCommit: string,
): Promise<PublishReport> {
  if (render.problems.length > 0) {
    const lines = [
      refused(render.problems.length),
      ...render.problems.map((problem) => problemLine(problem.message)),
      NOTHING_CHANGED_LINE,
    ];
    return report('refused', lines, 'not-tried', NOT_TRIED);
  }

  const { result, client } = await preflight(env, handle, connect);
  const remote = result.remote;
  if (client === undefined || remote === undefined) {
    return report('stopped', [result.message ?? ''], 'not-tried', NOT_TRIED);
  }

  // README first (BR6.1), written only when it differs (BR5.1, BR5.2).
  const before = await readReadme(client, remote, 'read');
  if (typeof before === 'string') {
    return report('readme-failed', [readmeFailed(before)], 'failed', NOT_TRIED, before);
  }
  let readme: ReadmeState = 'unchanged';
  if (planReadme(render.readme, before.readme) !== 'same') {
    try {
      await client.putReadme(remote.repo, {
        branch: remote.defaultBranch,
        message: commitMessage(shortCommit),
        text: render.readme,
        sha: before.readme?.sha,
        author: {
          name: remote.login,
          email: `${remote.userId}+${remote.login}@users.noreply.github.com`,
        },
      });
      readme = 'changed';
    } catch (error) {
      const failure = errorText(error);
      const after = await readReadme(client, remote, 're-read');
      if (typeof after !== 'string' && sameText(render.readme, after.readme)) {
        readme = 'changed';
      } else if (typeof after !== 'string' && after.readme?.sha === before.readme?.sha) {
        return report('readme-failed', [readmeFailed(failure)], 'failed', NOT_TRIED, failure);
      } else {
        const repoName = `${remote.repo.owner}/${remote.repo.name}`;
        return report(
          'outcome-unknown',
          [outcomeUnknown(failure, repoName)],
          'unknown',
          NOT_TRIED,
          failure,
        );
      }
    }
  }

  // Then the fields: only the differing ones, in one update (BR5.3, BR2.3).
  const changes = planFields(render.fields, remote.fields);
  const fields: Record<FieldName, FieldState> = {
    name: 'unchanged',
    bio: 'unchanged',
    website: 'unchanged',
  };
  if (changes.length > 0) {
    const sent: Partial<Record<FieldName, string>> = {};
    for (const field of changes) {
      sent[field] = render.fields[field];
    }
    let failure: string | undefined;
    try {
      const stored = await client.updateProfile(sent, 'update');
      const mismatches = storedMismatches(sent, stored);
      for (const field of changes) {
        fields[field] = mismatches.includes(field) ? 'failed' : 'changed';
      }
      if (mismatches.length > 0) {
        failure = mismatches.map(storedDiffers).join('; ');
      }
    } catch (error) {
      failure = errorText(error);
      const noAnswer = error instanceof GitHubError && error.status === null;
      if (noAnswer && (await fieldsConfirmed(client, sent))) {
        // The update landed although its answer was lost.
        failure = undefined;
        for (const field of changes) {
          fields[field] = 'changed';
        }
      } else if (noAnswer) {
        for (const field of changes) {
          fields[field] = 'unknown';
        }
        const line = fieldsOutcomeUnknown(
          failure,
          remote.login,
          readme === 'changed' ? 'changed' : 'unchanged',
        );
        return report('outcome-unknown', [line], readme, fields, failure);
      } else {
        for (const field of changes) {
          fields[field] = 'failed';
        }
      }
    }
    if (failure !== undefined) {
      const line =
        readme === 'changed'
          ? fieldsFailedReadmeChanged(failure)
          : fieldsFailedReadmeUnchanged(failure);
      return report('fields-failed', [line], readme, fields, failure);
    }
  }

  if (readme === 'unchanged' && changes.length === 0) {
    return report('nothing-changed', [nothingChanged()], readme, fields);
  }
  const lines = [
    updated({
      readme: readme === 'changed' ? 'changed' : 'unchanged',
      name: fields.name === 'changed' ? 'changed' : 'unchanged',
      bio: fields.bio === 'changed' ? 'changed' : 'unchanged',
      website: fields.website === 'changed' ? 'changed' : 'unchanged',
    }),
  ];
  if (readme === 'changed') {
    lines.push(commitLine(shortCommit));
  }
  return report('updated', lines, readme, fields);
}

/** Reads README.md; gives the error line instead of throwing for a GitHub failure. */
async function readReadme(
  client: GitHubClient,
  remote: RemoteProfile,
  purpose: 'read' | 're-read',
): Promise<{ readme: RemoteReadme | undefined } | string> {
  try {
    return { readme: await client.getReadme(remote.repo, remote.defaultBranch, purpose) };
  } catch (error) {
    return errorText(error);
  }
}
