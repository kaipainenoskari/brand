import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { workflowProblems } from './workflow-rules.ts';

const WORKFLOWS = '.github/workflows';
const FIXTURES = 'tests/fixtures/workflows';
const PROFILE = `${WORKFLOWS}/profile.yml`;
const checkYml = readFileSync(`${WORKFLOWS}/check.yml`, 'utf8');

function fixture(name: string): string {
  return readFileSync(`${FIXTURES}/${name}`, 'utf8');
}

describe('workflows (BR8.1 to BR8.4, NFR5.16 to NFR5.18, NFR9.1)', () => {
  it('finds no problem in any real workflow', () => {
    const files = readdirSync(WORKFLOWS).map((name) => ({
      path: `${WORKFLOWS}/${name}`,
      text: readFileSync(`${WORKFLOWS}/${name}`, 'utf8'),
    }));
    expect(files.map((file) => file.path).sort()).toEqual([
      `${WORKFLOWS}/check.yml`,
      `${WORKFLOWS}/profile.yml`,
    ]);
    expect(workflowProblems(files, checkYml)).toEqual([]);
  });

  it('finds no problem in the passing fixture', () => {
    expect(
      workflowProblems([{ path: PROFILE, text: fixture('pass/profile.yml') }], checkYml),
    ).toEqual([]);
  });

  it.each([
    ['trigger-push.yml', 'the only trigger is workflow_dispatch, with no inputs'],
    ['trigger-inputs.yml', 'the only trigger is workflow_dispatch, with no inputs'],
    ['permissions-write.yml', 'permissions are contents: read at the top level only'],
    ['job-permissions.yml', 'permissions are contents: read at the top level only'],
    ['concurrency-missing.yml', "concurrency group 'profile' must not cancel in progress"],
    ['concurrency-cancels.yml', "concurrency group 'profile' must not cancel in progress"],
    ['second-job.yml', 'there is exactly one job, publish'],
    ['no-environment.yml', 'the job runs in the environment profile'],
    ['job-timeout.yml', 'the job times out within 15 minutes and the publish step within 5'],
    ['step-timeout.yml', 'the job times out within 15 minutes and the publish step within 5'],
    ['pin-tag.yml', "every action is pinned to a 40-character SHA, the same as check.yml's"],
    ['pin-differs.yml', "every action is pinned to a 40-character SHA, the same as check.yml's"],
    ['other-action.yml', 'only checkout, setup-node and setup-bun are used, and no cache'],
    ['cache-step.yml', 'only checkout, setup-node and setup-bun are used, and no cache'],
    ['node-cache.yml', 'setup-node has package-manager-cache: false'],
    ['bun-cache.yml', 'setup-bun has no-cache: true'],
    ['persist-credentials.yml', 'checkout has persist-credentials: false'],
    ['install-unfrozen.yml', 'the install uses --frozen-lockfile'],
    ['expression-in-run.yml', 'no ${{ inside a run: value'],
    [
      'step-order.yml',
      'the steps are guard, checkout, setup-node, setup-bun, install, check, publish in order',
    ],
    [
      'guard-not-first.yml',
      'the steps are guard, checkout, setup-node, setup-bun, install, check, publish in order',
    ],
    ['token-elsewhere.yml', 'PROFILE_TOKEN and secrets. appear only in the publish step env'],
  ])('fails %s with exactly its problem', (name, problem) => {
    expect(workflowProblems([{ path: PROFILE, text: fixture(`fail/${name}`) }], checkYml)).toEqual([
      `${PROFILE}: ${problem}`,
    ]);
  });

  it('fails a file that is not .yml or .yaml', () => {
    const path = `${WORKFLOWS}/notes.txt`;
    expect(workflowProblems([{ path, text: fixture('fail/extension.txt') }], checkYml)).toEqual([
      `${path}: a workflow file ends in .yml or .yaml`,
    ]);
  });

  it('fails another workflow that names the publish command', () => {
    const path = `${WORKFLOWS}/other.yml`;
    expect(
      workflowProblems([{ path, text: fixture('fail/other-mentions-publish.yml') }], checkYml),
    ).toEqual([`${path}: only profile.yml publishes the profile or names its secret`]);
  });

  it('fails another workflow that names the secret', () => {
    const path = `${WORKFLOWS}/other.yml`;
    const text = checkYml.replace('run: bun run check', 'run: echo "$PROFILE_TOKEN"');
    expect(workflowProblems([{ path, text }], checkYml)).toEqual([
      `${path}: only profile.yml publishes the profile or names its secret`,
    ]);
  });
});
