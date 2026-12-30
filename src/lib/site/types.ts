import type { LoadedBrandData } from '../brand/load.ts';
import type { ShownNumber } from '../receipts/proof.ts';
import type {
  AgentRun,
  ApprovalKind,
  LoopLap,
  ReceiptsExport,
  ReviewFinding,
  StepLoop,
  TimelineStep,
} from '../receipts/schema.ts';
import type { LoadedWriting } from '../writing/load.ts';
import type { WorkAnchor } from '../writing/schema.ts';

/**
 * The Site's shared shapes (u5 functional-spec "Derived views";
 * logical-components "Site library"). Every count a view returns is a
 * `ShownNumber` made by `shown()`, never a bare number (BR2.1).
 */

/** The hand-written Work page words (BR4.1), as `step-lines.yaml` holds them. */
export interface StepLines {
  story: string[];
  /** Construction piece names by unit slug. */
  units: Record<string, string>;
  /** One line per step key. */
  lines: Record<string, string>;
  /** One found problem in plain words, by the check's `lapRef`. */
  problems: Record<string, string>;
}

/** The lookups built once per build (performance-design "Index once"). */
export interface SiteIndex {
  stepByKey: ReadonlyMap<string, TimelineStep>;
  loopByStep: ReadonlyMap<string, StepLoop>;
  findingsByStep: ReadonlyMap<string, readonly ReviewFinding[]>;
  agentsByStep: ReadonlyMap<string, readonly AgentRun[]>;
  lapsByStep: ReadonlyMap<string, readonly LoopLap[]>;
}

/** The build-scoped site data every page reads (BR1.1). */
export interface SiteData {
  brand: LoadedBrandData;
  writing: Pick<LoadedWriting, 'guides' | 'notes'>;
  exported: ReceiptsExport;
  stepLines: StepLines;
  /** The build commit the record links point at. */
  commit: string;
  index: SiteIndex;
}

/** One fatal problem found while assembling the site data (BR1.3, BR3.1, BR3.2). */
export interface SiteProblem {
  /** The repo-relative file the problem is about. */
  file: string;
  /** The step key, when the problem is about one. */
  stepKey?: string;
  /** The field path inside the file, when there is one. */
  field?: string;
  message: string;
}

/** `<file> <field> <stepKey>: <message>`, leaving out what the problem does not have. */
export function formatSiteProblem(problem: SiteProblem): string {
  const field = problem.field === undefined ? '' : ` ${problem.field}`;
  const step = problem.stepKey === undefined ? '' : ` (${problem.stepKey})`;
  return `${problem.file}${field}${step}: ${problem.message}`;
}

/** The one error the site data throws: every fatal problem at once, each with its file and field. */
export class SiteError extends Error {
  readonly problems: readonly SiteProblem[];

  constructor(problems: readonly SiteProblem[]) {
    const lines = problems.map((problem) => `  ${formatSiteProblem(problem)}`);
    super(`site: ${problems.length} fatal problem(s):\n${lines.join('\n')}`);
    this.name = 'SiteError';
    this.problems = problems;
  }
}

/** Which header link is marked current (BR1.7). */
export type HeaderCurrent = 'home' | 'guides' | 'work' | 'about' | 'none';

/** A link that is plain text when its value is still a draft (BR1.5). */
export interface TextLink {
  label: string;
  /** Null for a `TODO:` draft: drawn as text, never as a link. */
  href: string | null;
}

/** Home: one claim card (BR2.6, BR5.1). */
export interface CardView {
  id: string;
  label: string;
  statement: string;
  summary: string;
  state: 'counted' | 'summary-only';
  /** One per receipt key, in key order; empty when summary-only. */
  counts: ShownNumber[];
  href: string;
  linkText: string;
}

export type MethodVariant = 'agent-graph' | 'loop';

/** Home: one method card (BR5.2). */
export interface MethodCardView {
  anchor: WorkAnchor;
  variant: MethodVariant;
  title: string;
  gist: string;
  guideHref: string;
  workHref: string;
}

/** A guide or note in a list (Home latest, the Guides page notes). */
export interface PieceItem {
  kind: 'guide' | 'note';
  title: string;
  /** `YYYY-MM-DD`. */
  date: string;
  gist: string;
  href: string;
  draft: boolean;
}

/** The Guides page: guides first, then notes (U4 BR3.2). */
export interface GuideListView {
  guides: (PieceItem & { variant: MethodVariant })[];
  notes: PieceItem[];
}

/** "Counted from the record on <date>" (BR4.6). */
export interface CountedOnView {
  /** The export's `generatedAt` as a UTC date, `YYYY-MM-DD`. */
  date: string;
  /** `REPO_URL/commit/<export commit>`. */
  href: string;
}

/** A step's approval wording (BR4.5). */
export type ApprovalView =
  | { kind: 'approved'; approvalKind: ApprovalKind; text: string; href: string }
  | { kind: 'waiting'; text: string }
  | { kind: 'not-checked-again'; text: string }
  | { kind: 'not-in-record'; text: string };

/** One row of the Work loop table, one per step in timeline order. */
export interface LoopRow {
  stepKey: string;
  stepName: string;
  decisions: ShownNumber | undefined;
  reviews: ShownNumber | undefined;
  findings: ShownNumber | undefined;
  settled: ShownNumber | undefined;
  approval: ApprovalView;
}

/** One row of the running-totals table (functional-spec review fix minor 2). */
export interface RunningTotalRow {
  stepKey: string;
  stepName: string;
  decisions: ShownNumber | undefined;
  findings: ShownNumber | undefined;
  settled: ShownNumber | undefined;
  reviews: ShownNumber | undefined;
}

/** The Loops guide's generated block (BR3.3). */
export interface WorkedStepView {
  stepKey: string;
  stepName: string;
  recordHref: string;
  counts: {
    decisions: ShownNumber | undefined;
    reviews: ShownNumber | undefined;
    findings: ShownNumber | undefined;
    settled: ShownNumber | undefined;
  };
  approval: ApprovalView;
  /** True when this block is the page's first use of an outcome word (BR3.5). */
  showOutcomeNote: boolean;
  /** Steps that moved on with no gate (`loopExits.no-gate`). */
  honestCount: ShownNumber | undefined;
  row: LoopRow | undefined;
  running: RunningTotalRow[];
  /** Every finding of the build and what happened to it. */
  totals: FindingTotalsView;
}

/** One agent that worked on the build (FR2.8). */
export interface AgentSummary {
  role: string;
  agent: string;
  /** The agent name with `aidlc-` and `-agent` dropped. */
  name: string;
  runs: ShownNumber;
  /** The first record file that names it, in timeline order. */
  href: string;
}

/** One kind of shared context. */
export interface ContextSummary {
  label: string;
  files: ShownNumber;
  href: string;
}

/** One line of the agent graph (mockups H3). */
export interface AgentLine {
  from: string;
  verb: 'directs' | 'writes' | 'reads';
  to: string;
  href: string;
}

/** The `#agent-graph` guide's block, and the Work section. */
export interface AgentsView {
  agents: AgentSummary[];
  context: ContextSummary[];
  lines: AgentLine[];
}

/** One finding row (BR4.4). */
export interface FindingRowView {
  findingRef: string;
  findingId: string;
  stepName: string;
  outcome: 'settled' | 'raised';
  /** Shown in brackets when not empty (decision 10). */
  severity: string | null;
  sentence: string;
  href: string;
}

/** One step's findings under its own heading, with the id the timeline links to. */
export interface FindingGroupView {
  id: string;
  title: string;
  rows: FindingRowView[];
}

export interface FindingTotalsView {
  total: ShownNumber | undefined;
  settled: ShownNumber | undefined;
  /** Not confirmed as solved, from checks that sent the work back. */
  sentBack: ShownNumber | undefined;
  /** Not confirmed as solved, from checks that passed. */
  notes: ShownNumber | undefined;
}

/** One agent line on an open timeline step. */
export interface StepAgentView {
  role: string;
  name: string;
  runs: ShownNumber;
}

/** A step's loop line (BR4.5). */
export interface LoopLineView {
  reviewed: boolean;
  decisions: ShownNumber | undefined;
  reviews: ShownNumber | undefined;
  findings: ShownNumber | undefined;
  settled: ShownNumber | undefined;
  approval: ApprovalView;
}

/** One step on the Work timeline. */
export interface TimelineStepView {
  stepKey: string;
  stepName: string;
  /** From `step-lines.yaml`; null shows `fallbackCounts` (BR4.2). */
  line: string | null;
  fallbackCounts: ShownNumber[];
  loop: LoopLineView;
  agents: StepAgentView[];
  /** The anchor of its findings in the findings list; null when it has none. */
  findingsId: string | null;
  recordHref: string;
}

/** A Construction piece under its phase (BR4.3). */
export interface TimelinePiece {
  unit: string;
  title: string;
  counts: ShownNumber[];
  steps: TimelineStepView[];
}

/** One phase of the timeline (BR4.3). */
export interface TimelineGroup {
  phase: string;
  title: string;
  counts: ShownNumber[];
  /** Steps outside any unit, in timeline order. */
  steps: TimelineStepView[];
  pieces: TimelinePiece[];
}

/** One experience or education row. */
export interface DatedRow {
  id: string;
  title: string;
  subtitle: string;
  summary: string | null;
  /** "YYYY-MM – YYYY-MM" or "YYYY-MM – now". */
  dates: string;
  start: string;
  end: string | null;
}

export interface ContactView {
  /** As stored, in the parenthesis form; never a link (BR1.6). */
  email: string;
  links: TextLink[];
}

export interface PhotoView {
  src: string;
  alt: string;
}
