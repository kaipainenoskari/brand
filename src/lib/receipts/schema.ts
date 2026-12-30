import { z } from 'zod';

/**
 * The receipts export, format version 2 (u3 `entities.md` and its revision 2;
 * TS-8, TS-10). Every object is strict, so an unknown key is refused (NFR8.2).
 */

/** The export format this build understands. */
export const EXPORT_FORMAT_VERSION = 2;
/** The counting rule this build understands: `rules.md` plus R-26 to R-39 (NFR11.3). */
export const COUNTING_RULE_VERSION = 3;

/**
 * A repo-relative path made of plain segments separated by forward slashes
 * (security-design "Links"): no scheme, no leading slash, backslash, drive
 * letter, `?`, `#` or `%`. A `..` segment is refused separately.
 */
export const SOURCE_PATH_PATTERN = /^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/;

export function isSafeSourcePath(path: string): boolean {
  return SOURCE_PATH_PATTERN.test(path) && !path.split('/').includes('..');
}

export const COMMIT_PATTERN = /^[0-9a-f]{40}$/;
export const DIGEST_PATTERN = /^[0-9a-f]{64}$/;
/** Lower-case letters and digits in groups joined by single hyphens (NFR8.4). */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isSlug(value: string): boolean {
  return SLUG_PATTERN.test(value);
}

const repoPath = z.string().refine(isSafeSourcePath, {
  message: 'must be a repo-relative path with forward slashes and no ".." segment',
});
const slug = z.string().regex(SLUG_PATTERN, 'must be a lower-case slug');
const count = z.number().int().min(0);
const isoTime = z.iso.datetime();
const nonEmpty = z.string().min(1, 'must not be empty');

export const RECEIPT_KEYS = [
  'stages-done',
  'decisions',
  'review-findings',
  'findings-settled',
  'reviews',
] as const;
export const PHASES = [
  'initialization',
  'ideation',
  'inception',
  'construction',
  'operation',
] as const;
export const EVENT_TYPES = [
  'gate-approved',
  'gate-rejected',
  'plan-approved',
  'plan-changes',
  'stage-jumped',
  'review-completed',
  'unit-started',
  'unit-completed',
] as const;
export const VERDICTS = ['READY', 'NOT-READY'] as const;
export const LAP_CAUSES = ['first', 'fix', 'oskari-changes', 'revisited', 'reworked'] as const;
export const LOOP_EXITS = [
  'approved',
  'no-gate',
  'reopened',
  'waiting',
  'not-checked-again',
] as const;
export const APPROVAL_KINDS = ['gate', 'plan', 'checkpoint'] as const;
export const AGENT_ROLES = ['lead', 'reviewer', 'developer'] as const;
export const AGENT_KINDS = ['stage-lead', 'review-pass', 'code-build'] as const;
export const CONTEXT_LABELS = ['state file', 'step diary', 'rules', 'step outputs'] as const;

export const receiptSchema = z.strictObject({
  key: z.enum(RECEIPT_KEYS),
  count,
  unit: nonEmpty,
  sourcePath: repoPath,
});

export const decisionSchema = z.strictObject({
  question: nonEmpty,
  letters: z.array(z.string().regex(/^[A-Z]$/, 'must be one capital letter')),
  choice: z.string(),
  recommended: z.boolean(),
  note: z.string().nullable(),
  questionsPath: repoPath,
});

export const timelineStepSchema = z.strictObject({
  stepKey: nonEmpty,
  phase: z.enum(PHASES),
  stage: slug,
  stageName: nonEmpty,
  unit: slug.nullable(),
  attempt: z.number().int().min(1),
  order: count,
  done: z.boolean(),
  waiting: z.boolean(),
  reopened: z.boolean(),
  decisions: z.array(decisionSchema),
  findingRefs: z.array(nonEmpty),
  recordPath: repoPath,
});

export const reviewFindingSchema = z.strictObject({
  findingRef: nonEmpty,
  stepKey: nonEmpty,
  findingId: nonEmpty,
  severity: z.string(),
  text: z.string(),
  outcome: z.enum(['settled', 'raised']),
  reviewPath: repoPath,
});

export const totalsPointSchema = z.strictObject({
  stepKey: nonEmpty,
  decisions: count,
  findingsRaised: count,
  findingsSettled: count,
  reviews: count,
});

export const recordEventSchema = z.strictObject({
  type: z.enum(EVENT_TYPES),
  at: isoTime,
  stage: slug,
  unit: slug.nullable(),
  stages: z.array(slug),
  byOskari: z.boolean(),
});

export const approvalSchema = z.strictObject({
  kind: z.enum(APPROVAL_KINDS),
  at: isoTime,
  href: repoPath,
});

export const stepLoopSchema = z.strictObject({
  stepKey: nonEmpty,
  exit: z.enum(LOOP_EXITS),
  approval: approvalSchema.nullable(),
});

export const fixSourceSchema = z.strictObject({
  kind: z.enum(['review', 'diary']),
  href: repoPath,
});

export const loopLapSchema = z.strictObject({
  lapRef: nonEmpty,
  stepKey: nonEmpty,
  lap: z.number().int().min(1),
  verdict: z.enum(VERDICTS),
  findings: count,
  reviewer: slug,
  cause: z.enum(LAP_CAUSES),
  fixSource: fixSourceSchema.nullable(),
  at: isoTime.nullable(),
  reviewHref: repoPath,
});

export const agentRunSchema = z.strictObject({
  runRef: nonEmpty,
  stepKey: nonEmpty,
  role: z.enum(AGENT_ROLES),
  agent: slug,
  kind: z.enum(AGENT_KINDS),
  recordHref: repoPath,
});

export const sharedContextSchema = z.strictObject({
  contextKey: nonEmpty,
  stepKey: nonEmpty,
  label: z.enum(CONTEXT_LABELS),
  recordHref: repoPath,
});

export const loopTotalsSchema = z.strictObject({
  loops: count,
  checks: count,
  checksFailed: count,
  fixedCheckedAgain: count,
  fixedNotCheckedAgain: count,
  approvedByOskari: count,
  /** Of those, the approvals of a result: at a gate or a checkpoint, never of a plan. */
  resultsApproved: count,
});

/** The committed receipts export (ADR-002), format version 2. */
export const receiptsExportSchema = z.strictObject({
  formatVersion: z.literal(EXPORT_FORMAT_VERSION),
  countingRuleVersion: z.literal(COUNTING_RULE_VERSION),
  generatedAt: isoTime,
  commit: z.string().regex(COMMIT_PATTERN, 'must be 40 lowercase hex characters'),
  recordsDigest: z.string().regex(DIGEST_PATTERN, 'must be 64 lowercase hex characters'),
  receipts: z.array(receiptSchema),
  timeline: z.array(timelineStepSchema),
  findings: z.array(reviewFindingSchema),
  totals: z.array(totalsPointSchema),
  loops: z.array(stepLoopSchema),
  laps: z.array(loopLapSchema),
  agents: z.array(agentRunSchema),
  context: z.array(sharedContextSchema),
  loopTotals: loopTotalsSchema,
  events: z.array(recordEventSchema),
});

export type ReceiptKey = (typeof RECEIPT_KEYS)[number];
export type Phase = (typeof PHASES)[number];
export type EventType = (typeof EVENT_TYPES)[number];
export type Verdict = (typeof VERDICTS)[number];
export type LapCause = (typeof LAP_CAUSES)[number];
export type LoopExit = (typeof LOOP_EXITS)[number];
export type ApprovalKind = (typeof APPROVAL_KINDS)[number];
export type ContextLabel = (typeof CONTEXT_LABELS)[number];

export type Receipt = z.infer<typeof receiptSchema>;
export type Decision = z.infer<typeof decisionSchema>;
export type TimelineStep = z.infer<typeof timelineStepSchema>;
export type ReviewFinding = z.infer<typeof reviewFindingSchema>;
export type TotalsPoint = z.infer<typeof totalsPointSchema>;
export type RecordEvent = z.infer<typeof recordEventSchema>;
export type Approval = z.infer<typeof approvalSchema>;
export type StepLoop = z.infer<typeof stepLoopSchema>;
export type FixSource = z.infer<typeof fixSourceSchema>;
export type LoopLap = z.infer<typeof loopLapSchema>;
export type AgentRun = z.infer<typeof agentRunSchema>;
export type SharedContext = z.infer<typeof sharedContextSchema>;
export type LoopTotals = z.infer<typeof loopTotalsSchema>;
export type ReceiptsExport = z.infer<typeof receiptsExportSchema>;
