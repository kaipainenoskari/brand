import { beforeAll, describe, expect, it } from 'vitest';
import { GitHubError, type Operation } from '../../src/lib/github/client.ts';
import { publish, type PublishEnv } from '../../src/lib/github/publish.ts';
import { render, type RenderResult } from '../../src/lib/github/render.ts';
import {
  createFakeClient,
  freshState,
  nextSha,
  type FakeFailures,
  type FakeState,
} from './fake-client.ts';
import { loadBrand, loadWritingFixture } from './fixtures.ts';

const HANDLE = 'example-person';
const ENV: PublishEnv = {
  GITHUB_ACTIONS: 'true',
  GITHUB_REF: 'refs/heads/main',
  GITHUB_REPOSITORY: 'example-person/brand',
  GITHUB_SHA: 'abcdef1234567890abcdef1234567890abcdef12',
};
const FAKE_TOKEN = 'zz-fake-publish-test-token-9f8e7d6c5b4a39281706f5e4d3c2b1a0';
const STOP = 'Stopped before any change: ';

let rendered: RenderResult;
let emails: string[];

beforeAll(async () => {
  const brand = await loadBrand('full');
  rendered = render(brand, await loadWritingFixture('full'));
  emails = [brand.displayEmail, brand.plainEmail];
});

interface RunOptions {
  failures?: FakeFailures;
  env?: PublishEnv;
  handle?: string;
  result?: RenderResult;
  noClient?: boolean;
  shortCommit?: string;
}

async function run(state: FakeState, options: RunOptions = {}) {
  const fake = createFakeClient(state, options.failures);
  let connected = 0;
  const report = await publish(
    options.result ?? rendered,
    options.handle ?? HANDLE,
    options.env ?? ENV,
    () => {
      connected += 1;
      return options.noClient === true ? undefined : fake.client;
    },
    options.shortCommit ?? 'abcdef1',
  );
  const ops = fake.calls.map((call) => call.operation);
  // NFR5.22: no outcome makes more than one README write or more than one field update.
  expect(ops.filter((op) => op === 'README write').length).toBeLessThanOrEqual(1);
  expect(ops.filter((op) => op === 'profile update').length).toBeLessThanOrEqual(1);
  return { report, calls: fake.calls, ops, connected, state: fake.state };
}

const PREFLIGHT: Operation[] = ['user read', 'repository read', 'push check', 'profile probe'];

describe('publish: happy path (BR5, BR6.4, BR5.5)', () => {
  it('creates the README and sets the bio on a fresh profile', async () => {
    const { report, ops } = await run(freshState());
    expect(report.lines).toEqual([
      'Profile updated: README changed, name unchanged, bio changed, website unchanged',
      'README commit: Update profile from brand@abcdef1',
    ]);
    expect(report.outcome).toBe('updated');
    expect(report.exitCode).toBe(0);
    expect(ops).toEqual([...PREFLIGHT, 'README read', 'README write', 'profile update']);
  });

  it('uses the short commit it is handed, not the commit variables (findings 1 and 4)', async () => {
    const { report, calls } = await run(freshState(), {
      env: { ...ENV, GITHUB_SHA: '9999999999999999999999999999999999999999' },
      shortCommit: '1234abc',
    });
    expect(report.lines[1]).toBe('README commit: Update profile from brand@1234abc');
    const write = calls.find((call) => call.operation === 'README write');
    expect((write?.args as { message: string }).message).toBe('Update profile from brand@1234abc');
  });

  it('changes nothing on a second run; the probe is the only update', async () => {
    const state = freshState();
    await run(state);
    const second = await run(state);
    expect(second.report.lines).toEqual([
      'Nothing changed: README unchanged, name unchanged, bio unchanged, website unchanged',
    ]);
    expect(second.report.exitCode).toBe(0);
    expect(second.ops).toEqual([...PREFLIGHT, 'README read']);
  });
});

describe('publish: refusal and the first checks (BR3.3, BR4.1, BR4.2)', () => {
  it('refuses on one problem before connecting', async () => {
    const result: RenderResult = {
      ...rendered,
      problems: [
        {
          kind: 'brand-draft',
          where: 'profile.nowLine',
          message: 'brand data profile.nowLine is a draft',
        },
      ],
    };
    const { report, calls, connected } = await run(freshState(), { result });
    expect(report.lines).toEqual([
      'profile: refusing to publish: 1 problem(s)',
      'profile: brand data profile.nowLine is a draft',
      'Nothing changed.',
    ]);
    expect(report.outcome).toBe('refused');
    expect(report.exitCode).toBe(1);
    expect(calls).toEqual([]);
    expect(connected).toBe(0);
  });

  it('stops outside Actions without connecting', async () => {
    const env: PublishEnv = { ...ENV };
    delete env.GITHUB_ACTIONS;
    const { report, connected } = await run(freshState(), { env });
    expect(report.lines).toEqual([
      `${STOP}publish runs only in the profile workflow on GitHub Actions; use bun run profile to preview`,
    ]);
    expect(report.outcome).toBe('stopped');
    expect(connected).toBe(0);
  });

  it('stops on another branch without connecting', async () => {
    const { report, connected } = await run(freshState(), {
      env: { ...ENV, GITHUB_REF: 'refs/heads/x' },
    });
    expect(report.lines).toEqual([
      `${STOP}publish runs only on main (this run is on refs/heads/x)`,
    ]);
    expect(connected).toBe(0);
  });

  it('names the secret and the repository when there is no token', async () => {
    const { report, connected, calls } = await run(freshState(), { noClient: true });
    expect(report.lines).toEqual([
      `${STOP}PROFILE_TOKEN is not set. Add it as a secret of the 'profile' environment in example-person/brand's settings`,
    ]);
    expect(report.exitCode).toBe(1);
    expect(connected).toBe(1);
    expect(calls).toEqual([]);
  });
});

describe('publish: each preflight check failing in turn (BR4.3 to BR4.7)', () => {
  const cases: [string, Partial<FakeState>, FakeFailures, Operation, string][] = [
    [
      '401 on the user read',
      {},
      { 'user read': new GitHubError('user read', 401, 'Bad credentials') },
      'user read',
      `${STOP}PROFILE_TOKEN was refused by GitHub (401): it is wrong or has expired`,
    ],
    [
      'another login',
      { user: { login: 'someone-else', id: 1, name: null, bio: null, website: null } },
      {},
      'user read',
      `${STOP}PROFILE_TOKEN belongs to someone-else, not example-person`,
    ],
    [
      'repository 404',
      {},
      { 'repository read': new GitHubError('repository read', 404, 'Not Found') },
      'repository read',
      `${STOP}PROFILE_TOKEN cannot read example-person/example-person: give it access to that repository with Contents set to Read and write`,
    ],
    [
      'repository 403',
      {},
      { 'repository read': new GitHubError('repository read', 403, 'Forbidden') },
      'repository read',
      `${STOP}PROFILE_TOKEN cannot read example-person/example-person: give it access to that repository with Contents set to Read and write`,
    ],
    [
      'canPush false',
      { canPush: false },
      {},
      'push check',
      `${STOP}PROFILE_TOKEN cannot push to example-person/example-person: set its Contents permission to Read and write`,
    ],
    [
      'probe 403',
      {},
      { 'profile probe': new GitHubError('profile probe', 403, 'Resource not accessible') },
      'profile probe',
      `${STOP}PROFILE_TOKEN cannot update the profile: set its account permission Profile to Read and write`,
    ],
    [
      'the probe changing a value',
      { probeAnswer: { bio: 'something else' } },
      {},
      'profile probe',
      `${STOP}the profile probe changed a value; check the profile by hand`,
    ],
    [
      '503 on the repository read',
      {},
      { 'repository read': new GitHubError('repository read', 503, 'Service Unavailable') },
      'repository read',
      `${STOP}GitHub did not answer (503); run the workflow again`,
    ],
    [
      '429 on the user read',
      {},
      { 'user read': new GitHubError('user read', 429, 'Too Many Requests') },
      'user read',
      `${STOP}GitHub did not answer (429); run the workflow again`,
    ],
    [
      'a timeout on the push check',
      {},
      { 'push check': new GitHubError('push check', null, 'timed out after 30 s') },
      'push check',
      `${STOP}GitHub did not answer (timed out after 30 s); run the workflow again`,
    ],
    [
      'a redirect on the user read',
      {},
      { 'user read': new GitHubError('user read', 301, 'redirect not followed') },
      'user read',
      `${STOP}GitHub did not answer (301); run the workflow again`,
    ],
    [
      'a rate-limit 403 on the user read',
      {},
      { 'user read': new GitHubError('user read', 403, 'API rate limit exceeded') },
      'user read',
      `${STOP}user read: GitHub answered 403 API rate limit exceeded`,
    ],
    [
      'an unexpected answer on the probe',
      {},
      { 'profile probe': new GitHubError('profile probe', 200, 'unexpected answer') },
      'profile probe',
      `${STOP}profile probe: GitHub answered 200 unexpected answer`,
    ],
  ];

  it.each(cases)(
    'stops on %s, recording nothing after it',
    async (_name, state, failures, last, line) => {
      const { report, ops } = await run(freshState(state), { failures });
      expect(report.lines).toEqual([line]);
      expect(report.outcome).toBe('stopped');
      expect(report.exitCode).toBe(1);
      expect(report.readme).toBe('not-tried');
      expect(ops).toEqual(PREFLIGHT.slice(0, PREFLIGHT.indexOf(last) + 1));
    },
  );

  it('throws on a failure that is not a GitHubError', async () => {
    await expect(run(freshState(), { failures: { 'user read': 'reject' } })).rejects.toThrow(
      'fake rejection in user read',
    );
  });
});

describe('publish: probe bodies (BR4.5)', () => {
  it('sends only the non-null keys, with the values read', async () => {
    const { calls } = await run(freshState());
    expect(calls[3]).toEqual({
      operation: 'profile probe',
      args: { changes: { name: 'Example Person', website: 'https://example.test/' } },
    });
  });

  it('sends { name: "" } when all three are null', async () => {
    const state = freshState({
      user: { login: HANDLE, id: 7, name: null, bio: null, website: null },
    });
    const { calls } = await run(state);
    expect(calls[3]).toEqual({ operation: 'profile probe', args: { changes: { name: '' } } });
  });
});

describe('publish: write shape (BR2.2, BR5.2, BR5.4, NFR6.11, NFR6.12)', () => {
  it('sends only name, bio and website in every update', async () => {
    const state = freshState({
      user: { login: HANDLE, id: 7, name: 'Old', bio: 'Old bio', website: 'https://old.test/' },
    });
    const { calls } = await run(state);
    const updates = calls.filter((call) => call.operation.startsWith('profile'));
    expect(updates).toHaveLength(2);
    for (const update of updates) {
      const { changes } = update.args as { changes: Record<string, string> };
      for (const key of Object.keys(changes)) {
        expect(['name', 'bio', 'website']).toContain(key);
      }
    }
    expect((updates[1]?.args as { changes: unknown }).changes).toEqual(rendered.fields);
  });

  it('writes on the default branch with the compared sha, the message and the noreply identity', async () => {
    const old = { sha: nextSha(), text: 'old README\n' };
    const { calls } = await run(freshState({ readme: old, defaultBranch: 'trunk' }));
    const write = calls.find((call) => call.operation === 'README write');
    expect(write?.args).toEqual({
      repo: { owner: HANDLE, name: HANDLE },
      branch: 'trunk',
      message: 'Update profile from brand@abcdef1',
      text: rendered.readme,
      sha: old.sha,
      author: { name: 'example-person', email: '4242+example-person@users.noreply.github.com' },
    });
  });

  it('names some-one/some-one in every repository call', async () => {
    const state = freshState({
      user: { login: 'Some-One', id: 9, name: null, bio: null, website: null },
    });
    const { calls, report } = await run(state, { handle: 'some-one' });
    expect(report.exitCode).toBe(0);
    const repoCalls = calls.filter((call) => 'repo' in (call.args as object));
    expect(repoCalls.length).toBeGreaterThanOrEqual(4);
    for (const call of repoCalls) {
      expect((call.args as { repo: unknown }).repo).toEqual({
        owner: 'some-one',
        name: 'some-one',
      });
    }
  });

  it('never sends the email outside the README text', async () => {
    const { calls } = await run(freshState());
    for (const call of calls) {
      const args = { ...(call.args as Record<string, unknown>) };
      delete args.text;
      const json = JSON.stringify(args);
      for (const email of emails) {
        expect(json).not.toContain(email);
      }
    }
  });
});

describe('publish: order and failures (BR6.1 to BR6.3, BR2.3, NFR11.7)', () => {
  it('writes the README before the fields', async () => {
    const { ops } = await run(freshState());
    expect(ops.indexOf('README write')).toBeLessThan(ops.indexOf('profile update'));
  });

  const conflict = () => new GitHubError('README write', 409, 'README.md does not match');
  const old = () => ({ sha: nextSha(), text: 'old README\n' });

  it('reports nothing changed when the re-read shows the old blob', async () => {
    const { report, ops } = await run(freshState({ readme: old() }), {
      failures: { 'README write': conflict() },
    });
    expect(report.lines).toEqual([
      'Nothing changed: README update failed: README write: GitHub answered 409 README.md does not match. Fields not tried.',
    ]);
    expect(report.outcome).toBe('readme-failed');
    expect(report.exitCode).toBe(1);
    expect(ops).not.toContain('profile update');
    expect(ops.at(-1)).toBe('README re-read');
  });

  it('counts the README as changed when the re-read shows the rendered text', async () => {
    const { report, ops } = await run(freshState({ readme: old(), afterFailedWrite: 'landed' }), {
      failures: { 'README write': conflict() },
    });
    expect(report.outcome).toBe('updated');
    expect(report.readme).toBe('changed');
    expect(ops.at(-1)).toBe('profile update');
  });

  it('reports outcome unknown when the re-read shows a third text', async () => {
    const { report, ops } = await run(
      freshState({ readme: old(), afterFailedWrite: { sha: nextSha(), text: 'third\n' } }),
      { failures: { 'README write': conflict() } },
    );
    expect(report.lines).toEqual([
      'Outcome unknown: README update failed: README write: GitHub answered 409 README.md does not match, and GitHub did not confirm the file. Check README.md in example-person/example-person by hand, then run the workflow again. Fields not tried.',
    ]);
    expect(report.readme).toBe('unknown');
    expect(report.exitCode).toBe(1);
    expect(ops).not.toContain('profile update');
  });

  it('reports outcome unknown when the re-read fails', async () => {
    const { report, ops } = await run(freshState({ readme: old() }), {
      failures: {
        'README write': conflict(),
        'README re-read': new GitHubError('README re-read', 500, 'Server Error'),
      },
    });
    expect(report.outcome).toBe('outcome-unknown');
    expect(ops).not.toContain('profile update');
  });

  it('reports nothing changed when a create fails and the file is still absent', async () => {
    const { report } = await run(freshState(), {
      failures: { 'README write': new GitHubError('README write', 422, 'Invalid request') },
    });
    expect(report.outcome).toBe('readme-failed');
  });

  it('reports a failed first README read as nothing changed', async () => {
    const { report, ops } = await run(freshState(), {
      failures: { 'README read': new GitHubError('README read', 500, 'Server Error') },
    });
    expect(report.lines).toEqual([
      'Nothing changed: README update failed: README read: GitHub answered 500 Server Error. Fields not tried.',
    ]);
    expect(ops).not.toContain('README write');
  });

  it('says the README was updated when the fields fail after it', async () => {
    const { report } = await run(freshState(), {
      failures: { 'profile update': new GitHubError('profile update', 422, 'Validation Failed') },
    });
    expect(report.lines).toEqual([
      'README updated, fields not updated: profile update: GitHub answered 422 Validation Failed. Run the workflow again to finish.',
    ]);
    expect(report.outcome).toBe('fields-failed');
    expect(report.exitCode).toBe(1);
    expect(report.fields.bio).toBe('failed');
  });

  it('says nothing changed when the fields fail with the README unchanged', async () => {
    const state = freshState({ readme: { sha: nextSha(), text: rendered.readme } });
    const { report } = await run(state, {
      failures: { 'profile update': new GitHubError('profile update', 422, 'Validation Failed') },
    });
    expect(report.lines).toEqual([
      'Nothing changed: README unchanged, fields not updated: profile update: GitHub answered 422 Validation Failed',
    ]);
    expect(report.exitCode).toBe(1);
  });

  const timeout = () => new GitHubError('profile update', null, 'timed out after 30 s');

  it('counts the fields as updated when the update times out but the re-read shows them (finding 2)', async () => {
    const { report, ops, state } = await run(freshState({ afterFailedUpdate: 'landed' }), {
      failures: { 'profile update': timeout() },
    });
    expect(report.lines).toEqual([
      'Profile updated: README changed, name unchanged, bio changed, website unchanged',
      'README commit: Update profile from brand@abcdef1',
    ]);
    expect(report.outcome).toBe('updated');
    expect(report.exitCode).toBe(0);
    expect(report.fields.bio).toBe('changed');
    expect(report.error).toBeUndefined();
    expect(state.user.bio).toBe(rendered.fields.bio);
    expect(ops.slice(-2)).toEqual(['profile update', 'user read']);
  });

  it('reports outcome unknown when the update has no answer and the re-read shows old values', async () => {
    const { report, ops } = await run(freshState(), {
      failures: {
        'profile update': new GitHubError('profile update', null, 'network error'),
      },
    });
    expect(report.lines).toEqual([
      'Outcome unknown: profile update failed: profile update: no answer from GitHub (network error), and GitHub did not confirm the fields. Check the name, bio and website of example-person by hand, then run the workflow again. README changed.',
    ]);
    expect(report.outcome).toBe('outcome-unknown');
    expect(report.exitCode).toBe(1);
    expect(report.readme).toBe('changed');
    expect(report.fields).toEqual({ name: 'unchanged', bio: 'unknown', website: 'unchanged' });
    expect(ops.slice(-2)).toEqual(['profile update', 'user read']);
  });

  it('reports outcome unknown when the update times out and the re-read fails', async () => {
    const state = freshState({
      readme: { sha: nextSha(), text: rendered.readme },
      afterFailedUpdate: 'landed',
      reReadFailure: new GitHubError('user read', 502, 'Bad Gateway'),
    });
    const { report, ops } = await run(state, { failures: { 'profile update': timeout() } });
    expect(report.lines).toEqual([
      'Outcome unknown: profile update failed: profile update: no answer from GitHub (timed out after 30 s), and GitHub did not confirm the fields. Check the name, bio and website of example-person by hand, then run the workflow again. README unchanged.',
    ]);
    expect(report.outcome).toBe('outcome-unknown');
    expect(report.fields.bio).toBe('unknown');
    expect(ops.filter((op) => op === 'user read')).toHaveLength(2);
  });

  it('does not re-read the profile when the update has an answer', async () => {
    const { ops } = await run(freshState(), {
      failures: { 'profile update': new GitHubError('profile update', 422, 'Validation Failed') },
    });
    expect(ops.filter((op) => op === 'user read')).toHaveLength(1);
  });

  it('throws when the profile re-read fails with something that is not a GitHubError', async () => {
    const state = freshState();
    const fake = createFakeClient(state, { 'profile update': timeout() });
    let reads = 0;
    const client = {
      ...fake.client,
      getUser: async () => {
        reads += 1;
        if (reads > 1) {
          throw new TypeError('fake bug in the re-read');
        }
        return fake.client.getUser();
      },
    };
    await expect(publish(rendered, HANDLE, ENV, () => client, 'abcdef1')).rejects.toThrow(
      'fake bug in the re-read',
    );
  });

  it('reports a bio GitHub stored differently as failed', async () => {
    const { report } = await run(
      freshState({ store: (field, value) => (field === 'bio' ? value.slice(0, 10) : value) }),
    );
    expect(report.fields.bio).toBe('failed');
    expect(report.lines).toEqual([
      'README updated, fields not updated: bio: GitHub stored a different bio. Run the workflow again to finish.',
    ]);
  });

  it('skips the README and finishes the fields on the run after a field failure', async () => {
    const state = freshState();
    await run(state, {
      failures: { 'profile update': new GitHubError('profile update', 502, 'Bad Gateway') },
    });
    const second = await run(state);
    expect(second.ops).not.toContain('README write');
    expect(second.report.lines).toEqual([
      'Profile updated: README unchanged, name unchanged, bio changed, website unchanged',
    ]);
  });

  it('never lets a token carried on an error reach a line', async () => {
    const withHeaders = (op: Operation, status: number) =>
      Object.assign(new GitHubError(op, status, 'Forbidden'), {
        headers: { authorization: `Bearer ${FAKE_TOKEN}` },
      });
    const reports = [
      (await run(freshState(), { failures: { 'user read': withHeaders('user read', 403) } }))
        .report,
      (
        await run(freshState(), {
          failures: { 'profile update': withHeaders('profile update', 403) },
        })
      ).report,
      (await run(freshState(), { failures: { 'README write': withHeaders('README write', 403) } }))
        .report,
    ];
    for (const report of reports) {
      expect(JSON.stringify(report)).not.toContain(FAKE_TOKEN);
    }
  });
});
