import {
  GitHubError,
  type FieldName,
  type GitHubClient,
  type Operation,
  type RemoteUser,
  type StoredFields,
} from '../../src/lib/github/client.ts';

/**
 * An in-memory GitHubClient for the publish tests (u7 logical-components).
 * It records every call, keeps its writes so a second run sees them, and holds
 * no token.
 */

export interface FakeReadme {
  sha: string;
  text: string;
  /** False makes the fake answer without content, as `bytes: undefined`. */
  bytesKnown?: boolean;
}

export interface FakeState {
  user: RemoteUser;
  defaultBranch: string;
  canPush: boolean;
  readme: FakeReadme | undefined;
  /** What the README holds after a failed write: the rendered text ('landed') or another file. */
  afterFailedWrite?: 'landed' | FakeReadme;
  /** Values the probe answer differs by, to fake a probe that changed something. */
  probeAnswer?: Partial<StoredFields>;
  /** How GitHub stores a sent value, for example trimmed. */
  store?: (field: FieldName, value: string) => string;
  /** 'landed' stores a field update's values even though the update then fails. */
  afterFailedUpdate?: 'landed';
  /** Fails every user read after the first one, as a failed profile re-read. */
  reReadFailure?: GitHubError;
}

export interface FakeCall {
  operation: Operation;
  args: unknown;
}

export type FakeFailures = Partial<Record<Operation, GitHubError | 'reject'>>;

let shaCounter = 0;
export function nextSha(): string {
  shaCounter += 1;
  return shaCounter.toString(16).padStart(40, 'b');
}

export function freshState(overrides: Partial<FakeState> = {}): FakeState {
  return {
    user: {
      login: 'example-person',
      id: 4242,
      name: 'Example Person',
      bio: null,
      website: 'https://example.test/',
    },
    defaultBranch: 'main',
    canPush: true,
    readme: undefined,
    ...overrides,
  };
}

export function createFakeClient(
  state: FakeState,
  failures: FakeFailures = {},
): { client: GitHubClient; calls: FakeCall[]; state: FakeState } {
  const calls: FakeCall[] = [];
  let userReads = 0;

  async function step(operation: Operation, args: unknown): Promise<void> {
    calls.push({ operation, args });
    const failure = failures[operation];
    if (failure === 'reject') {
      throw new Error(`fake rejection in ${operation}`);
    }
    if (failure !== undefined) {
      throw failure;
    }
    await Promise.resolve();
  }

  function stored(): StoredFields {
    return { name: state.user.name, bio: state.user.bio, website: state.user.website };
  }

  const client: GitHubClient = {
    async getUser() {
      await step('user read', {});
      userReads += 1;
      if (userReads > 1 && state.reReadFailure !== undefined) {
        throw state.reReadFailure;
      }
      return { ...state.user };
    },
    async getRepository(repo) {
      await step('repository read', { repo });
      return { defaultBranch: state.defaultBranch };
    },
    async canPush(repo) {
      await step('push check', { repo });
      return state.canPush;
    },
    async getReadme(repo, branch, purpose) {
      await step(purpose === 'read' ? 'README read' : 'README re-read', { repo, branch });
      const readme = state.readme;
      if (readme === undefined) {
        return undefined;
      }
      return {
        sha: readme.sha,
        bytes: readme.bytesKnown === false ? undefined : new TextEncoder().encode(readme.text),
      };
    },
    async putReadme(repo, write) {
      calls.push({ operation: 'README write', args: { repo, ...write } });
      const failure = failures['README write'];
      if (failure !== undefined) {
        if (state.afterFailedWrite === 'landed') {
          state.readme = { sha: nextSha(), text: write.text };
        } else if (state.afterFailedWrite !== undefined) {
          state.readme = state.afterFailedWrite;
        }
        throw failure === 'reject' ? new Error('fake rejection in README write') : failure;
      }
      if (write.sha !== state.readme?.sha) {
        throw new GitHubError('README write', 409, `README.md does not match ${write.sha ?? ''}`);
      }
      state.readme = { sha: nextSha(), text: write.text };
    },
    async updateProfile(changes, purpose) {
      const store = state.store ?? ((_field: FieldName, value: string) => value);
      function apply(): void {
        for (const field of ['name', 'bio', 'website'] as const) {
          const value = changes[field];
          if (value !== undefined) {
            state.user[field] = value === '' ? null : store(field, value);
          }
        }
      }
      if (
        purpose === 'update' &&
        failures['profile update'] !== undefined &&
        state.afterFailedUpdate === 'landed'
      ) {
        apply();
      }
      await step(purpose === 'probe' ? 'profile probe' : 'profile update', { changes });
      if (purpose === 'probe' && state.probeAnswer !== undefined) {
        return { ...stored(), ...state.probeAnswer };
      }
      apply();
      return stored();
    },
  };

  return { client, calls, state };
}
