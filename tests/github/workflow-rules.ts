import { parse } from 'yaml';

/**
 * The workflow rules (u7 security-design "The publish workflow", cicd-pipeline
 * "The profile workflow file"; BR8.1 to BR8.4, NFR5.12, NFR5.13, NFR5.15 to
 * NFR5.18, NFR9.1). Every file gets the extension, `${{`-in-`run:` and
 * no-publish-mention rules; the job-shape rules apply to profile.yml only
 * (plan contradiction 4).
 */

export interface WorkflowFile {
  path: string;
  text: string;
}

type Step = Record<string, unknown> & {
  name?: unknown;
  uses?: unknown;
  run?: unknown;
  with?: Record<string, unknown>;
  env?: unknown;
  'timeout-minutes'?: unknown;
};

const ALLOWED_ACTIONS = ['actions/checkout', 'actions/setup-node', 'oven-sh/setup-bun'];
const STEP_ORDER = ['guard', 'checkout', 'setup-node', 'setup-bun', 'install', 'check', 'publish'];
const TOKEN_ENV = { PROFILE_TOKEN: '${{ secrets.PROFILE_TOKEN }}' };

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function baseName(path: string): string {
  return path.split(/[\\/]/).pop() ?? path;
}

function isProfile(path: string): boolean {
  return /^profile\.ya?ml$/.test(baseName(path));
}

function stepsOf(doc: Record<string, unknown>): Step[] {
  const steps: Step[] = [];
  for (const job of Object.values(asRecord(doc.jobs))) {
    const list = asRecord(job).steps;
    if (Array.isArray(list)) {
      steps.push(...list.map((step) => asRecord(step) as Step));
    }
  }
  return steps;
}

function actionOf(step: Step): string | undefined {
  return typeof step.uses === 'string' ? step.uses.split('@')[0] : undefined;
}

function kindOf(step: Step): string | undefined {
  const action = actionOf(step);
  if (action === 'actions/checkout') return 'checkout';
  if (action === 'actions/setup-node') return 'setup-node';
  if (action === 'oven-sh/setup-bun') return 'setup-bun';
  const run = typeof step.run === 'string' ? step.run : '';
  if (run.includes('refs/heads/main')) return 'guard';
  if (run.startsWith('bun install')) return 'install';
  if (run.trim() === 'bun run check') return 'check';
  if (run.trim() === 'bun run profile:publish') return 'publish';
  return undefined;
}

function count(text: string, needle: string): number {
  return text.split(needle).length - 1;
}

/** The pinned `action -> sha` pairs of check.yml. */
function pins(checkYml: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const step of stepsOf(asRecord(parse(checkYml)))) {
    if (typeof step.uses === 'string') {
      const [action, sha] = step.uses.split('@');
      if (action !== undefined && sha !== undefined) {
        map.set(action, sha);
      }
    }
  }
  return map;
}

function profileProblems(path: string, text: string, checkYml: string): string[] {
  const problems: string[] = [];
  const add = (message: string) => problems.push(`${path}: ${message}`);
  const doc = asRecord(parse(text));
  const jobs = asRecord(doc.jobs);
  const job = asRecord(jobs.publish);
  const steps = stepsOf(doc);

  const on = asRecord(doc.on);
  if (Object.keys(on).join() !== 'workflow_dispatch' || on.workflow_dispatch != null) {
    add('the only trigger is workflow_dispatch, with no inputs');
  }

  const permissions = asRecord(doc.permissions);
  const jobPermissions = Object.values(jobs).some((value) => 'permissions' in asRecord(value));
  if (JSON.stringify(permissions) !== '{"contents":"read"}' || jobPermissions) {
    add('permissions are contents: read at the top level only');
  }

  const concurrency = asRecord(doc.concurrency);
  if (concurrency.group !== 'profile' || concurrency['cancel-in-progress'] !== false) {
    add("concurrency group 'profile' must not cancel in progress");
  }

  if (Object.keys(jobs).join() !== 'publish') {
    add('there is exactly one job, publish');
  }

  if (job.environment !== 'profile') {
    add('the job runs in the environment profile');
  }

  const publishStep = steps.find((step) => kindOf(step) === 'publish');
  const jobTimeout = job['timeout-minutes'];
  const stepTimeout = publishStep?.['timeout-minutes'];
  if (
    typeof jobTimeout !== 'number' ||
    jobTimeout > 15 ||
    typeof stepTimeout !== 'number' ||
    stepTimeout > 5
  ) {
    add('the job times out within 15 minutes and the publish step within 5');
  }

  const pinned = pins(checkYml);
  const badPin = steps.some((step) => {
    if (typeof step.uses !== 'string') return false;
    const [action, sha = ''] = step.uses.split('@');
    const checkSha = action === undefined ? undefined : pinned.get(action);
    return !/^[0-9a-f]{40}$/.test(sha) || (checkSha !== undefined && checkSha !== sha);
  });
  if (badPin) {
    add("every action is pinned to a 40-character SHA, the same as check.yml's");
  }

  const actions = steps.map(actionOf).filter((action) => action !== undefined);
  if (actions.some((action) => !ALLOWED_ACTIONS.includes(action))) {
    add('only checkout, setup-node and setup-bun are used, and no cache');
  }

  const node = steps.find((step) => actionOf(step) === 'actions/setup-node');
  if (node?.with?.['package-manager-cache'] !== false) {
    add('setup-node has package-manager-cache: false');
  }

  const bun = steps.find((step) => actionOf(step) === 'oven-sh/setup-bun');
  if (bun?.with?.['no-cache'] !== true) {
    add('setup-bun has no-cache: true');
  }

  const checkout = steps.find((step) => actionOf(step) === 'actions/checkout');
  if (checkout?.with?.['persist-credentials'] !== false) {
    add('checkout has persist-credentials: false');
  }

  const install = steps.find((step) => kindOf(step) === 'install');
  if (typeof install?.run !== 'string' || !install.run.includes('--frozen-lockfile')) {
    add('the install uses --frozen-lockfile');
  }

  const order = steps.map(kindOf).filter((kind) => kind !== undefined);
  if (order.join() !== STEP_ORDER.join()) {
    add('the steps are guard, checkout, setup-node, setup-bun, install, check, publish in order');
  }

  const tokenOnlyThere =
    JSON.stringify(publishStep?.env) === JSON.stringify(TOKEN_ENV) &&
    count(text, 'PROFILE_TOKEN') === 2 &&
    count(text, 'secrets.') === 1;
  if (!tokenOnlyThere) {
    add('PROFILE_TOKEN and secrets. appear only in the publish step env');
  }
  return problems;
}

/** Every problem of the given workflow files, one line each. */
export function workflowProblems(files: readonly WorkflowFile[], checkYml: string): string[] {
  const problems: string[] = [];
  for (const { path, text } of files) {
    if (!/\.ya?ml$/.test(path)) {
      problems.push(`${path}: a workflow file ends in .yml or .yaml`);
      continue;
    }
    for (const step of stepsOf(asRecord(parse(text)))) {
      if (typeof step.run === 'string' && step.run.includes('${{')) {
        problems.push(`${path}: no \${{ inside a run: value`);
        break;
      }
    }
    if (isProfile(path)) {
      problems.push(...profileProblems(path, text, checkYml));
    } else if (
      ['profile:publish', 'scripts/github/publish', 'PROFILE_TOKEN', 'secrets.'].some((word) =>
        text.includes(word),
      )
    ) {
      problems.push(`${path}: only profile.yml publishes the profile or names its secret`);
    }
  }
  return problems;
}
