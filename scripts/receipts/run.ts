/**
 * Receipts command (functional-spec W1, revision 2):
 * `bun run receipts [recordPath] [outputPath]`.
 *
 * Reads one build record read-only and writes the committed v2 export in one
 * step (temporary file, then rename): the counts, the timeline, the findings,
 * the cumulative totals, the review loops, the agents, the shared context and
 * the kept audit events, then the extended digest. It never calls the
 * network; git runs only through git.ts. Only main catches errors.
 */
import { existsSync, readFileSync } from 'node:fs';
import { rename as fsRename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { formatNotice, type Notice } from '../../src/lib/receipts/errors.ts';
import {
  DEFAULT_LOCATION,
  readFacts,
  type RecordFacts,
  type RecordLocation,
} from '../../src/lib/receipts/facts/index.ts';
import { exportConsistencyProblems } from '../../src/lib/receipts/load.ts';
import { loopTotals } from '../../src/lib/receipts/loop.ts';
import {
  COUNTING_RULE_VERSION,
  EXPORT_FORMAT_VERSION,
  isSafeSourcePath,
  receiptsExportSchema,
  type Decision,
  type LoopLap,
  type Receipt,
  type ReceiptsExport,
  type ReviewFinding,
  type StepLoop,
  type TimelineStep,
} from '../../src/lib/receipts/schema.ts';
import { totals, type StepCounts } from '../../src/lib/receipts/totals.ts';
import { countDoneStages } from './count.ts';
import { parseQuestions } from './decisions.ts';
import { isSettled, mergeFindings, parseReview } from './findings.ts';
import { localGit, type GitReader } from './git.ts';

export const DEFAULT_RECORD_PATH = DEFAULT_LOCATION.recordPath;
export const DEFAULT_MEMORY_PATH = DEFAULT_LOCATION.memoryPath;
export const DEFAULT_OUTPUT_PATH = 'src/data/receipts.json';

export interface RunOptions {
  /** The repository root on disk; paths in the export are relative to it. */
  root?: string;
  /** The record folder (`R`), repo-relative. */
  recordPath?: string;
  /** The rules folder, repo-relative. */
  memoryPath?: string;
  outputPath?: string;
  git?: GitReader;
  rename?: (from: string, to: string) => Promise<void>;
  now?: () => Date;
  log?: (message: string) => void;
  warn?: (message: string) => void;
}

export interface BuildResult {
  exported: ReceiptsExport;
  notices: Notice[];
  facts: RecordFacts;
}

export interface RunResult extends BuildResult {
  outputPath: string;
  seconds: number;
}

const RECEIPT_UNITS = {
  'stages-done': 'stages',
  decisions: 'decisions',
  'review-findings': 'findings',
  'findings-settled': 'settled',
  reviews: 'reviews',
} as const;

const RECEIPT_LABELS = {
  'stages-done': 'Stages done',
  decisions: 'Decisions',
  'review-findings': 'Review findings',
  'findings-settled': 'Findings settled',
  reviews: 'Reviews',
} as const;

function location(options: RunOptions): RecordLocation {
  return {
    root: options.root ?? '.',
    recordPath: (options.recordPath ?? DEFAULT_RECORD_PATH).replace(/\\/g, '/').replace(/\/+$/, ''),
    memoryPath: (options.memoryPath ?? DEFAULT_MEMORY_PATH).replace(/\\/g, '/').replace(/\/+$/, ''),
  };
}

/** Every path the export links to must be safe and exist before anything is written (R-22). */
function checkHrefs(root: string, exported: ReceiptsExport): void {
  const hrefs = new Set<string>([
    ...exported.receipts.map((receipt) => receipt.sourcePath),
    ...exported.timeline.map((step) => step.recordPath),
    ...exported.timeline.flatMap((step) =>
      step.decisions.map((decision) => decision.questionsPath),
    ),
    ...exported.findings.map((finding) => finding.reviewPath),
    ...exported.loops.flatMap((loop) => (loop.approval === null ? [] : [loop.approval.href])),
    ...exported.laps.flatMap((lap) => [
      lap.reviewHref,
      ...(lap.fixSource === null ? [] : [lap.fixSource.href]),
    ]),
    ...exported.agents.map((agent) => agent.recordHref),
    ...exported.context.map((entry) => entry.recordHref),
  ]);
  const problems = [...hrefs].filter(
    (href) => !isSafeSourcePath(href) || !existsSync(join(root, href)),
  );
  if (problems.length > 0) {
    throw new Error(
      `The export would link to paths that do not exist:\n  ${problems.join('\n  ')}`,
    );
  }
}

/**
 * Builds the v2 export in memory (W1 revision 2; R-19, R-35, R-39). Throws
 * when the audit folder is missing, the state file cannot be counted, a
 * record file is malformed (RecordFormatError) or the result is invalid.
 */
export function buildReceipts(options: RunOptions = {}): BuildResult {
  const where = location(options);
  const git = options.git ?? localGit;
  const now = options.now ?? (() => new Date());

  const facts = readFacts(where);
  if (facts.auditMissing) {
    throw new Error(
      `${facts.folder} not found: the audit log is needed for approvals, causes and Construction progress`,
    );
  }
  const notices: Notice[] = [...facts.notices];

  const stateText = readFileSync(join(where.root, facts.stateHref), 'utf8');
  const counted = countDoneStages(stateText);
  if (counted.errors.length > 0) {
    throw new Error(
      `The build record ${facts.stateHref} cannot be counted:\n  ${counted.errors.join('\n  ')}`,
    );
  }

  const timeline: TimelineStep[] = [];
  const findings: ReviewFinding[] = [];
  const loops: StepLoop[] = [];
  const laps: LoopLap[] = [];
  const stepCounts: StepCounts[] = [];
  let anyStatus = false;

  for (const step of facts.steps) {
    const decisions: Decision[] = [];
    for (const file of step.files.questions) {
      const parsed = parseQuestions(file.text, file.path);
      decisions.push(...parsed.result);
      notices.push(...parsed.notices);
    }
    const perFile = step.files.reviews.map((review) => {
      const parsed = parseReview(review.text, review.path);
      notices.push(...parsed.notices);
      return { path: review.path, number: review.number, rows: parsed.result };
    });
    const merged = mergeFindings(step.stepKey, perFile);
    anyStatus ||= merged.anyStatus;
    findings.push(...merged.findings);

    timeline.push({
      stepKey: step.stepKey,
      phase: step.phase,
      stage: step.stage,
      stageName: step.stageName,
      unit: step.unit,
      attempt: step.attempt,
      order: step.order,
      done: step.done,
      waiting: step.waiting,
      reopened: step.reopened,
      decisions,
      findingRefs: merged.findings.map((finding) => finding.findingRef),
      recordPath: step.recordPath,
    });
    stepCounts.push({
      stepKey: step.stepKey,
      decisions: decisions.length,
      findingsRaised: merged.findings.length,
      findingsSettled: merged.findings.filter((finding) => finding.outcome === 'settled').length,
      reviews: step.files.reviews.length,
    });
    if (step.exit !== null) {
      loops.push({ stepKey: step.stepKey, exit: step.exit, approval: step.approval });
    }
    step.laps.forEach((lap, index) => {
      laps.push({
        lapRef: lap.lapRef,
        stepKey: lap.stepKey,
        lap: lap.lap,
        verdict: lap.verdict,
        // A review repeats what it confirms as solved; only what is still open counts for its check.
        findings: perFile[index]?.rows.filter((row) => !isSettled(row)).length ?? 0,
        reviewer: lap.reviewer,
        cause: lap.cause,
        fixSource: lap.fixSource,
        at: lap.at,
        reviewHref: lap.reviewHref,
      });
    });
  }

  // A questions or review file outside every step is not counted (R-12, R-13).
  const stepFolders = facts.steps.map((step) => `${step.recordPath}/`);
  for (const file of facts.digestFiles) {
    if (
      file.path !== facts.stateHref &&
      !stepFolders.some((folder) => file.path.startsWith(folder))
    ) {
      notices.push({ path: file.path, reason: 'not in any timeline step; not counted' });
    }
  }

  // R-19: which receipts are present.
  const sum = (field: keyof Omit<StepCounts, 'stepKey'>): number =>
    stepCounts.reduce((total, step) => total + step[field], 0);
  const hasQuestions = facts.steps.some((step) => step.files.questions.length > 0);
  const hasReviews = facts.steps.some((step) => step.files.reviews.length > 0);
  const receipt = (key: Receipt['key'], count: number, sourcePath: string): Receipt => ({
    key,
    count,
    unit: RECEIPT_UNITS[key],
    sourcePath,
  });
  const receipts: Receipt[] = [receipt('stages-done', counted.count, facts.stateHref)];
  if (hasQuestions) receipts.push(receipt('decisions', sum('decisions'), where.recordPath));
  if (hasReviews)
    receipts.push(receipt('review-findings', sum('findingsRaised'), where.recordPath));
  if (anyStatus)
    receipts.push(receipt('findings-settled', sum('findingsSettled'), where.recordPath));
  if (hasReviews) receipts.push(receipt('reviews', sum('reviews'), where.recordPath));

  const commit = git.head();
  if (commit === undefined) {
    throw new Error('No git repository: cannot read the current commit with `git rev-parse HEAD`');
  }

  const candidate: ReceiptsExport = {
    formatVersion: EXPORT_FORMAT_VERSION,
    countingRuleVersion: COUNTING_RULE_VERSION,
    generatedAt: now().toISOString(),
    commit,
    recordsDigest: facts.digest,
    receipts,
    timeline,
    findings,
    totals: totals(stepCounts),
    loops,
    laps,
    agents: facts.agents,
    context: facts.context,
    loopTotals: loopTotals(loops, laps),
    events: facts.events,
  };
  const exported = receiptsExportSchema.parse(candidate);
  const problems = exportConsistencyProblems(exported);
  if (problems.length > 0) {
    throw new Error(`The export is inconsistent:\n  ${problems.join('\n  ')}`);
  }
  checkHrefs(where.root, exported);
  return { exported, notices, facts };
}

/** Builds the export, writes it atomically and prints the summary (W1 step 4). */
export async function runReceipts(options: RunOptions = {}): Promise<RunResult> {
  const started = performance.now();
  const outputPath = options.outputPath ?? DEFAULT_OUTPUT_PATH;
  const rename = options.rename ?? fsRename;
  const log = options.log ?? console.log;
  const warn = options.warn ?? console.warn;
  const git = options.git ?? localGit;

  const built = buildReceipts({ ...options, git });
  const { exported, notices } = built;

  const temporaryPath = resolve(dirname(outputPath), `.receipts.${process.pid}.${Date.now()}.tmp`);
  try {
    await writeFile(temporaryPath, `${JSON.stringify(exported, null, 2)}\n`, { flag: 'wx' });
    await rename(temporaryPath, outputPath);
  } catch (cause) {
    await rm(temporaryPath, { force: true });
    throw new Error(`Cannot write the receipts export ${outputPath}; the old export is kept`, {
      cause,
    });
  }

  const recordPath = location(options).recordPath;
  if (git.isDirty(recordPath)) {
    warn(
      `Warning: ${recordPath} has uncommitted changes. The export only matches the linked files once the records and the export are committed together.`,
    );
  }

  for (const key of Object.keys(RECEIPT_LABELS) as Receipt['key'][]) {
    const found = exported.receipts.find((entry) => entry.key === key);
    log(`${RECEIPT_LABELS[key]}: ${found === undefined ? 'not in the export' : found.count}`);
  }
  const loopsLine = exported.loopTotals;
  log(
    `Loops: ${loopsLine.loops}, checks: ${loopsLine.checks}, checks failed: ${loopsLine.checksFailed}, ` +
      `fixed and checked again: ${loopsLine.fixedCheckedAgain}, fixed, not checked again: ${loopsLine.fixedNotCheckedAgain}, ` +
      `approved by Oskari: ${loopsLine.approvedByOskari}`,
  );
  log(`Steps: ${exported.timeline.length}, laps: ${exported.laps.length}`);
  log(`Records digest: ${exported.recordsDigest}`);
  const seconds = (performance.now() - started) / 1000;
  log(`Wrote ${outputPath} in ${seconds.toFixed(2)}s`);
  for (const notice of notices) {
    log(formatNotice(notice));
  }
  return { ...built, outputPath, seconds };
}

if (import.meta.main) {
  const [recordPath, outputPath] = process.argv.slice(2);
  try {
    await runReceipts({
      ...(recordPath === undefined ? {} : { recordPath }),
      ...(outputPath === undefined ? {} : { outputPath }),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const cause =
      error instanceof Error && error.cause instanceof Error ? `\n  (${error.cause.message})` : '';
    console.error(`receipts: ${message}${cause}`);
    process.exit(1);
  }
}
