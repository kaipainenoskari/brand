/**
 * `bun run profile:publish` (u7 W4; BR6.5, NFR5.14, NFR5.15). Runs only in
 * the profile workflow. Loads and renders, hands the pure `publish()` the five
 * non-secret variables and a `connect` callback, prints the report and
 * appends it to the run's summary page. The token is read only inside
 * `connectFromEnv` in `api.ts`, and only when `publish()` calls `connect`.
 * The build commit is worked out here, before anything connects, so the pure
 * library never reaches git (code review findings 1 and 4).
 */
import { appendFile } from 'node:fs/promises';
import type { GitHubClient } from '../../src/lib/github/client.ts';
import { cannotWriteSummary, commitUnknown, unexpectedError } from '../../src/lib/github/copy.ts';
import { publish, type PublishEnv } from '../../src/lib/github/publish.ts';
import { render } from '../../src/lib/github/render.ts';
import { summaryLines, summaryMarkdown } from '../../src/lib/github/report.ts';
import {
  readGitHead,
  resolveBuildCommit,
  type GitHeadReader,
} from '../../src/lib/receipts/commit.ts';
import { connectFromEnv } from './api.ts';
import { defaultInputs, loadSources, loaderMessage, type SourceInputs } from './sources.ts';

export interface PublishDeps {
  env: Record<string, string | undefined>;
  inputs: SourceInputs;
  out: { log(line: string): void; error(line: string): void };
  appendFile(path: string, text: string): Promise<void>;
  connect(env: Record<string, string | undefined>): GitHubClient | undefined;
  /** Reads the checked-out commit when neither commit variable is set. */
  gitHead: GitHeadReader;
}

const PUBLISH_KEYS = [
  'GITHUB_ACTIONS',
  'GITHUB_REF',
  'GITHUB_REPOSITORY',
  'GITHUB_SHA',
  'VERCEL_GIT_COMMIT_SHA',
] as const;

/** Copies the five non-secret variables by name; PROFILE_TOKEN is never one of them. */
export function pickPublishEnv(env: Record<string, string | undefined>): PublishEnv {
  const picked: PublishEnv = {};
  for (const key of PUBLISH_KEYS) {
    const value = env[key];
    if (value !== undefined) {
      picked[key] = value;
    }
  }
  return picked;
}

function defaultDeps(): PublishDeps {
  return {
    env: process.env,
    inputs: defaultInputs(),
    out: console,
    appendFile: (path, text) => appendFile(path, text, 'utf8'),
    connect: connectFromEnv,
    gitHead: readGitHead,
  };
}

/** The build commit's first seven characters, or undefined when none is found. */
function shortBuildCommit(env: PublishEnv, gitHead: GitHeadReader): string | undefined {
  try {
    return resolveBuildCommit({ ...env }, gitHead).slice(0, 7);
  } catch {
    return undefined;
  }
}

function reasonOf(error: unknown): string {
  if (error instanceof Error) {
    const code = (error as Error & { code?: unknown }).code;
    return typeof code === 'string' ? code : error.name;
  }
  return typeof error;
}

export async function main(deps: PublishDeps = defaultDeps()): Promise<number> {
  const summaryPath = deps.env.GITHUB_STEP_SUMMARY;

  async function appendSummary(text: string): Promise<void> {
    if (summaryPath === undefined || summaryPath === '') {
      return;
    }
    try {
      await deps.appendFile(summaryPath, text);
    } catch (error) {
      deps.out.error(cannotWriteSummary(reasonOf(error)));
    }
  }

  async function fail(lines: string[]): Promise<number> {
    for (const line of lines) {
      deps.out.error(line);
    }
    await appendSummary(summaryLines(lines));
    return 1;
  }

  let sources: Awaited<ReturnType<typeof loadSources>>;
  try {
    sources = await loadSources(deps.inputs);
  } catch (error) {
    return fail(loaderMessage(error));
  }

  const env = pickPublishEnv(deps.env);
  const shortCommit = shortBuildCommit(env, deps.gitHead);
  if (shortCommit === undefined) {
    return fail([commitUnknown()]);
  }

  try {
    const result = render(sources.brand, sources.writing);
    const report = await publish(
      result,
      sources.brand.data.profile.handle,
      env,
      () => deps.connect(deps.env),
      shortCommit,
    );
    for (const line of report.lines) {
      if (report.exitCode === 0) {
        deps.out.log(line);
      } else {
        deps.out.error(line);
      }
    }
    await appendSummary(summaryMarkdown(report));
    return report.exitCode;
  } catch (error) {
    // Only the error's name: its message may hold text only api.ts can redact.
    return fail([unexpectedError(error instanceof Error ? error.name : typeof error)]);
  }
}

if (import.meta.main) {
  process.exit(await main());
}
