import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { digest, type RecordFile } from '../digest.ts';
import { readDigestSet } from '../digest-set.ts';
import { RecordFormatError, type Notice } from '../errors.ts';
import {
  fixSource,
  lapCause,
  loopExit,
  stepApproval,
  stepEventFacts,
  type StepEventFacts,
} from '../loop.ts';
import {
  isSlug,
  type AgentRun,
  type Approval,
  type FixSource,
  type LapCause,
  type LoopExit,
  type RecordEvent,
  type SharedContext,
} from '../schema.ts';
import {
  parseState,
  reopeningJumps,
  steps,
  type StateInfo,
  type StepFolder,
  type StepInfo,
} from '../timeline.ts';
import { agentRuns, sharedContext, stepOutputs, type RecordText } from './agents.ts';
import { findFixLine } from './diary.ts';
import { readAuditFolder } from './events.ts';
import { readLaps, reviewNumber, type LapFact, type ReviewFile } from './laps.ts';

/**
 * `readFacts(location)`: everything the export reads from the record, other
 * than the questions and review tables (NFR design contract 1). It reads with
 * `node:fs` only, so the build can recompute the digest (R-24, R-38a), and
 * the receipts command adds the counts on top.
 */

export interface RecordLocation {
  /** The repository root on disk. */
  root: string;
  /** The record folder, repo-relative (`R`). */
  recordPath: string;
  /** The rules folder holding `team.md` and `project.md`, repo-relative. */
  memoryPath: string;
}

export const DEFAULT_LOCATION: RecordLocation = {
  root: '.',
  recordPath: 'aidlc/spaces/default/intents/261213-personal-site',
  memoryPath: 'aidlc/spaces/default/memory',
};

export interface StepFiles {
  /** The step's questions files, by name. */
  questions: RecordText[];
  /** The step's review files, by number. */
  reviews: ReviewFile[];
  codeSummary: RecordText | null;
  diaryHref: string | null;
}

export interface LapFacts extends LapFact {
  cause: LapCause;
  fixSource: FixSource | null;
  /** SHA-256 of the diary fix line, for the digest only. */
  fixLineDigest: string | null;
}

export interface StepFacts extends StepInfo {
  files: StepFiles;
  laps: LapFacts[];
  events: StepEventFacts;
  approval: Approval | null;
  /** Null for a step with no review file (R-35). */
  exit: LoopExit | null;
}

export interface RecordFacts {
  auditMissing: false;
  stateHref: string;
  state: StateInfo;
  steps: StepFacts[];
  events: RecordEvent[];
  agents: AgentRun[];
  context: SharedContext[];
  notices: Notice[];
  digestFiles: RecordFile[];
  digest: string;
}

export interface AuditMissing {
  auditMissing: true;
  /** The missing folder, repo-relative. */
  folder: string;
}

const PHASE_FOLDERS = ['ideation', 'inception', 'operation'] as const;

function readText(root: string, path: string): string {
  try {
    return readFileSync(join(root, path), 'utf8');
  } catch {
    throw new RecordFormatError(path, 0, 'cannot be read');
  }
}

function listDir(root: string, path: string): { files: string[]; folders: string[] } {
  if (!existsSync(join(root, path))) {
    return { files: [], folders: [] };
  }
  const entries = readdirSync(join(root, path), { withFileTypes: true });
  const sorted = (names: string[]): string[] => names.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return {
    files: sorted(entries.filter((entry) => entry.isFile()).map((entry) => entry.name)),
    folders: sorted(
      entries
        .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.aidlc-'))
        .map((entry) => entry.name),
    ),
  };
}

function readStepFiles(root: string, folder: string): StepFiles {
  const top = listDir(root, folder);
  const reviewNames = listDir(root, `${folder}/reviews`).files;
  const reviews: ReviewFile[] = [];
  for (const name of reviewNames) {
    const number = reviewNumber(name);
    if (number !== undefined) {
      const path = `${folder}/reviews/${name}`;
      reviews.push({ path, number, text: readText(root, path) });
    }
  }
  reviews.sort((a, b) => a.number - b.number);
  const questions = top.files
    .filter((name) => name.endsWith('-questions.md'))
    .map((name) => ({ path: `${folder}/${name}`, text: readText(root, `${folder}/${name}`) }));
  const summaryPath = `${folder}/code-summary.md`;
  return {
    questions,
    reviews,
    codeSummary: top.files.includes('code-summary.md')
      ? { path: summaryPath, text: readText(root, summaryPath) }
      : null,
    diaryHref: top.files.includes('memory.md') ? `${folder}/memory.md` : null,
  };
}

/** The step folders (R-12, R-13), unordered; `steps` orders them. */
function findStepFolders(root: string, recordPath: string, state: StateInfo): StepFolder[] {
  const folders: StepFolder[] = [];
  for (const phase of PHASE_FOLDERS) {
    for (const stage of listDir(root, `${recordPath}/${phase}`).folders) {
      if (
        isSlug(stage) &&
        state.stages.some((line) => line.phase === phase && line.stage === stage)
      ) {
        folders.push({ phase, stage, unit: null, path: `${recordPath}/${phase}/${stage}` });
      }
    }
  }
  for (const unit of listDir(root, `${recordPath}/construction`).folders) {
    if (!isSlug(unit)) {
      continue;
    }
    for (const stage of listDir(root, `${recordPath}/construction/${unit}`).folders) {
      const path = `${recordPath}/construction/${unit}/${stage}`;
      const hasQuestions = listDir(root, path).files.some((name) => name.endsWith('-questions.md'));
      const hasReview = listDir(root, `${path}/reviews`).files.some(
        (name) => reviewNumber(name) !== undefined,
      );
      if (isSlug(stage) && (hasQuestions || hasReview)) {
        folders.push({ phase: 'construction', stage, unit, path });
      }
    }
  }
  return folders;
}

/** The top-level Markdown files of a step folder, read for `Builds on:` lines. */
function readMarkdown(root: string, folder: string): RecordText[] {
  return listDir(root, folder)
    .files.filter((name) => name.endsWith('.md'))
    .map((name) => ({ path: `${folder}/${name}`, text: readText(root, `${folder}/${name}`) }));
}

/**
 * Reads the record's facts, or reports a missing `audit/` folder (R-39).
 * Throws `RecordFormatError` for a malformed kept event, review, reviewer or
 * developer line (R-26, R-28, R-29, R-33).
 */
export function readFacts(location: RecordLocation = DEFAULT_LOCATION): RecordFacts | AuditMissing {
  const { root, recordPath, memoryPath } = location;
  const audit = readAuditFolder(root, recordPath);
  if (audit.missing) {
    return { auditMissing: true, folder: audit.folder };
  }
  const events = audit.events;
  const stateHref = `${recordPath}/aidlc-state.md`;
  const state = parseState(readText(root, stateHref));
  const ordered = steps(state, findStepFolders(root, recordPath, state), events);
  const exists = (path: string): boolean => existsSync(join(root, path));
  const rulesHrefs = [`${memoryPath}/team.md`, `${memoryPath}/project.md`].filter(exists);

  const notices: Notice[] = [];
  const agents: AgentRun[] = [];
  const context: SharedContext[] = [];
  const stepFacts: StepFacts[] = [];

  for (const step of ordered) {
    const files = readStepFiles(root, step.recordPath);
    const questionsHref = files.questions[0]?.path ?? null;
    const jumps = reopeningJumps(step, ordered, state, events);
    const eventFacts = stepEventFacts(step, events, jumps, { stateHref, questionsHref });
    const read = readLaps(files.reviews, events, step);
    notices.push(...read.notices);
    const diaryText = files.diaryHref === null ? null : readText(root, files.diaryHref);

    const laps: LapFacts[] = read.result.map((lap, index) => {
      const prev = index === 0 ? null : (read.result[index - 1] ?? null);
      const nextReview = files.reviews[index + 1]?.path ?? null;
      const diaryFix =
        lap.verdict === 'NOT-READY' &&
        nextReview === null &&
        diaryText !== null &&
        files.diaryHref !== null
          ? findFixLine(diaryText, lap.at, files.diaryHref)
          : null;
      return {
        ...lap,
        cause: lapCause(prev, lap, eventFacts),
        fixSource: fixSource(lap, nextReview, diaryFix),
        fixLineDigest: diaryFix?.lineDigest ?? null,
      };
    });
    const approval = stepApproval(eventFacts);
    stepFacts.push({
      ...step,
      files,
      laps,
      events: eventFacts,
      approval,
      exit: laps.length === 0 ? null : loopExit(step, laps, approval),
    });

    agents.push(...agentRuns(step, stateHref, laps, files.codeSummary));
    const earlier = ordered.filter((other) => other.order < step.order);
    context.push(
      ...sharedContext(step.stepKey, {
        stateHref,
        diaryHref: files.diaryHref,
        rulesHrefs,
        outputHrefs: stepOutputs(recordPath, readMarkdown(root, step.recordPath), earlier, exists),
      }),
    );
  }

  const digestSet = readDigestSet(root, recordPath);
  notices.push(...digestSet.notices);
  return {
    auditMissing: false,
    stateHref,
    state,
    steps: stepFacts,
    events,
    agents,
    context,
    notices,
    digestFiles: digestSet.files,
    digest: digest(digestSet.files, digestFacts({ events, agents, context, steps: stepFacts })),
  };
}

/** The fact parts of the digest (R-38a), each computed from the record. */
export function digestFacts(facts: Pick<RecordFacts, 'events' | 'agents' | 'context' | 'steps'>) {
  return {
    events: facts.events,
    agents: facts.agents,
    context: facts.context,
    fixSources: facts.steps.flatMap((step) =>
      step.laps.map((lap) => ({
        lapRef: lap.lapRef,
        fixSource: lap.fixSource,
        line: lap.fixLineDigest,
      })),
    ),
  };
}

/** The record's current digest for the build, or null when the audit folder is missing (R-39). */
export function currentDigest(location: RecordLocation = DEFAULT_LOCATION): string | null {
  const facts = readFacts(location);
  return facts.auditMissing ? null : facts.digest;
}
