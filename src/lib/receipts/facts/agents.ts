import { RecordFormatError } from '../errors.ts';
import { isSlug, type AgentRun, type ContextLabel, type SharedContext } from '../schema.ts';

/**
 * The agent and context readers (R-33, R-34; FR2.8, NFR8.3). Pure: the
 * caller reads the files and says which paths exist. Only slugs and paths
 * leave these functions, never file text.
 */

/** The lead agent of every step (R-33): the orchestrating session that writes the state file. */
export const LEAD_AGENT = 'orchestrator';

export interface AgentStep {
  stepKey: string;
  stage: string;
  /** Repo-relative step folder. */
  recordPath: string;
}

export interface ReviewRun {
  reviewer: string;
  reviewHref: string;
}

export interface RecordText {
  /** Repo-relative path. */
  path: string;
  text: string;
}

const DEVELOPER_LINE = /^\*\*Developer:\*\*\s*(\S+)/;
const BUILDS_ON = /^\s*(?:[-*]\s+)?Builds on:/;
const BULLET = /^\s*[-*]\s+/;
const BACKTICKED = /`([^`]+)`/g;

function lines(text: string): string[] {
  return text.replace(/\r\n/g, '\n').split('\n');
}

/**
 * R-33: the developer named by the first `**Developer:**` line, or null when
 * there is none. A name that is not a slug stops the command (NFR8.4).
 */
export function readDeveloper(text: string, path: string): string | null {
  const all = lines(text);
  for (let index = 0; index < all.length; index += 1) {
    const match = DEVELOPER_LINE.exec(all[index] ?? '');
    if (match !== null) {
      const developer = (match[1] ?? '').replace(/[.,;:]+$/, '');
      if (!isSlug(developer)) {
        throw new RecordFormatError(
          path,
          index + 1,
          `developer ${JSON.stringify(developer)} is not a lower-case slug`,
        );
      }
      return developer;
    }
  }
  return null;
}

/**
 * The backticked paths of a file's `Builds on:` lines, with the bullet lines
 * that directly follow one, in file order.
 */
export function parseBuildsOn(text: string): string[] {
  const paths: string[] = [];
  let inList = false;
  for (const line of lines(text)) {
    if (BUILDS_ON.test(line)) {
      inList = true;
    } else if (!(inList && BULLET.test(line))) {
      inList = false;
      continue;
    }
    for (const match of line.matchAll(BACKTICKED)) {
      paths.push((match[1] ?? '').trim());
    }
  }
  return paths;
}

/**
 * R-33: one `stage-lead` run linked to the state file, one `review-pass` run
 * per review file, and for a `code-generation` step one `code-build` run when
 * its `code-summary.md` names a developer.
 */
export function agentRuns(
  step: AgentStep,
  stateHref: string,
  reviews: readonly ReviewRun[],
  codeSummary: RecordText | null,
): AgentRun[] {
  const runs: AgentRun[] = [
    {
      runRef: `${step.stepKey}/lead-1`,
      stepKey: step.stepKey,
      role: 'lead',
      agent: LEAD_AGENT,
      kind: 'stage-lead',
      recordHref: stateHref,
    },
  ];
  reviews.forEach((review, index) => {
    runs.push({
      runRef: `${step.stepKey}/reviewer-${index + 1}`,
      stepKey: step.stepKey,
      role: 'reviewer',
      agent: review.reviewer,
      kind: 'review-pass',
      recordHref: review.reviewHref,
    });
  });
  if (step.stage === 'code-generation' && codeSummary !== null) {
    const developer = readDeveloper(codeSummary.text, codeSummary.path);
    if (developer !== null) {
      runs.push({
        runRef: `${step.stepKey}/developer-1`,
        stepKey: step.stepKey,
        role: 'developer',
        agent: developer,
        kind: 'code-build',
        recordHref: codeSummary.path,
      });
    }
  }
  return runs;
}

function isPlainRelative(path: string): boolean {
  return (
    path !== '' &&
    !path.includes('\\') &&
    !path.startsWith('/') &&
    !/^[A-Za-z][A-Za-z0-9+.-]*:/.test(path) &&
    !path.split('/').some((segment) => segment === '..' || segment === '.')
  );
}

/**
 * R-34 step outputs: each earlier step's folder named by a backticked path in
 * a `Builds on:` line of one of this step's Markdown files. A path is taken
 * only when it resolves under the record (`R`) to an existing earlier step
 * folder or a file in it. Folders are deduplicated and kept in timeline order.
 */
export function stepOutputs(
  recordPath: string,
  files: readonly RecordText[],
  earlier: readonly AgentStep[],
  exists: (repoPath: string) => boolean,
): string[] {
  const named = new Set<string>();
  for (const file of files) {
    for (const raw of parseBuildsOn(file.text)) {
      let path = raw.replace(/\/+$/, '');
      if (path.startsWith(`${recordPath}/`)) {
        path = path.slice(recordPath.length + 1);
      }
      if (!isPlainRelative(path)) {
        continue;
      }
      const candidate = `${recordPath}/${path}`;
      if (!exists(candidate)) {
        continue;
      }
      const step = earlier.find(
        (entry) => candidate === entry.recordPath || candidate.startsWith(`${entry.recordPath}/`),
      );
      if (step !== undefined) {
        named.add(step.recordPath);
      }
    }
  }
  return earlier.map((step) => step.recordPath).filter((path) => named.has(path));
}

export interface ContextInput {
  stateHref: string;
  /** The step diary, when it exists. */
  diaryHref: string | null;
  /** The rules files that exist, team first. */
  rulesHrefs: readonly string[];
  /** From `stepOutputs`. */
  outputHrefs: readonly string[];
}

/** R-34: the context a step's agents share, in label order, each linked to its file or folder. */
export function sharedContext(stepKey: string, input: ContextInput): SharedContext[] {
  const result: SharedContext[] = [];
  const add = (label: ContextLabel, hrefs: readonly string[]): void => {
    hrefs.forEach((recordHref, index) => {
      result.push({ contextKey: `${stepKey}/${label}/${index + 1}`, stepKey, label, recordHref });
    });
  };
  add('state file', [input.stateHref]);
  add('step diary', input.diaryHref === null ? [] : [input.diaryHref]);
  add('rules', input.rulesHrefs);
  add('step outputs', input.outputHrefs);
  return result;
}
