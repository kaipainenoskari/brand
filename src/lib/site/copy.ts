import type { ApprovalKind } from '../receipts/schema.ts';

/**
 * Every fixed sentence on the site (security-design "One file for fixed
 * sentences"; NFR7.5). Only headings and link labels of one to four words
 * stay in the `.astro` markup. This file is on the U9 pre-launch content
 * review list, with `src/data/step-lines.yaml`. No string here holds a digit:
 * counts are never typed (BR2.1).
 */

/** After the first "settled" or "raised" on a page (BR3.5, reworded 2026-12-30). */
export const OUTCOME_NOTE =
  'Settled means a later review confirmed that the problem was solved. Raised means no review said so, even if it was fixed.';
/** What happened to every finding: each label follows its own count. */
export const FINDINGS_ACCOUNT = {
  lead: 'in all, and what happened to them:',
  settled: 'confirmed as solved by a later review',
  sentBack: 'more from checks that failed and sent the work back',
  notes: 'notes on work that passed',
  rest: 'The record doesn’t say what happened to every note.',
} as const;

/** The `home-hero` slot's fallback until U6 fills it (frontend-components "Diagram slots"). */
export const HOME_HERO_FALLBACK =
  'This site was built in loops: an agent drafts, a reviewer agent checks, Oskari decides.';
export const HOME_HERO_LINK = 'See every loop on the Work page';

/** The honest line after its count (a ShownCount of `loopExits.no-gate`). */
export const HONEST_LINE_AFTER_COUNT =
  'moved on by themselves, because I let that part of the build run on its own. The full record shows them as “approval not in record”.';

/** The full record's approvals line (mockups L1). */
export const APPROVALS_LINE = 'Approvals are shown on each step where the record has them.';

// Loop and approval wording (BR4.5).
export const NOT_REVIEWED = 'not reviewed';
export const REVIEWED = 'reviewed';
export const WAITING = 'waiting for human review';
export const NOT_IN_RECORD = 'approval not in record';
export const NOT_CHECKED_AGAIN = 'fixed, not checked again';
export const NOT_PASSED_LAST = 'last check found problems';
export const NO_FINDINGS = 'No review findings';

export function approvedBy(kind: ApprovalKind): string {
  return `approved by a human (${kind})`;
}

/** BR4.6: the line under the receipt grid and the full record's story. */
export const COUNTED_ON_PREFIX = 'Counted from the record on';

export const NO_NOTES = 'No notes yet.';

// Page not found (BR1.8).
export const NOT_FOUND_TITLE = 'Page not found';
export const NOT_FOUND_TEXT =
  'There’s nothing at this address. I’d like to blame an agent, but it’s probably the link.';
export const GO_HOME = 'Go to Home';
export const READ_GUIDES = 'Read the guides';

/** Plain-English glosses for the first AI-DLC word on a page (mockups M8). */
export const GLOSS = {
  stage: '(one step of the build)',
  reviewPass: '(one reviewer agent reading the step)',
  unit: '(one buildable piece)',
} as const;

// Link labels.
export const SEE_WORK = 'See it in the full record';
export function guideBackLink(title: string): string {
  return `How this works in general: ${title} guide`;
}
export const READ_GUIDE = 'Read the guide';
/** The contact link labels (ContactLine). */
export const CONTACT_LABELS = { github: 'GitHub', linkedin: 'LinkedIn' } as const;
/** The end of a date range that has not ended. */
export const NOW = 'now';
/** The method card titles (mockups M4), in the order Home shows them. */
export { METHOD_TITLES } from '../writing/schema.ts';
export const SEE_IN_BUILD = 'See it in this build';
export const ALL_GUIDES = 'All guides';
export const SKIP = 'Skip to content';
export const RECORD_LINK = 'Record';
export const SEE_FINDINGS = 'See its review findings';
export const REVIEW_LINK = 'review';

// Table captions.
export const AGENT_TABLE_CAPTION = 'The agents that built this site, from the record';
export const RUNNING_TOTALS_CAPTION = 'Running totals across the build';
export const LOOP_TABLE_CAPTION = "Each step's loop, from the record";

// U6: the diagrams' fixed words (u6 Step 11; BR1.6, BR3.1, BR3.5). They hold
// no digit and no record text; every number beside them is a ShownCount.
export const EVERY_LOOP_SUMMARY = 'Every loop, as a list';
export const FIX_NOT_RECORDED = 'fix not recorded';
export const MOVED_ON = 'moved on by itself';
export const REOPENED_LINE = 'approved earlier · reopened';
export const NO_LOOPS_YET = 'No loops in the record yet';
/** The numbers that open the full record, as their ShownCount labels. */
export const LOOP_NUMBER_LABELS = {
  loops: 'loops',
  checks: 'checks',
  checksFailed: 'checks found problems',
  approved: 'results approved by a human',
} as const;
/** The words of one pass line: "pass N · reviewer · N findings · ready". */
export const PASS_WORDS = {
  pass: 'pass',
  findings: 'findings',
  passes: 'passes',
  ready: 'ready',
  notReady: 'not ready',
  fix: 'fix',
  separator: ' · ',
} as const;

/** The words the thread's script writes (home loop story design, "Explore"). */
export const THREAD_WORDS = {
  slider: 'Choose a check on the thread',
  none: 'No check chosen yet',
  check: 'Check',
  of: 'of',
  passed: 'passed',
  problems: 'problems found',
  finding: 'finding',
  findings: 'findings',
  open: 'No later check passed.',
  review: 'Read the review',
  pause: 'Pause',
  turn: 'Turn',
} as const;
/** The parts of the build that are not a buildable piece. */
export const THREAD_PARTS = { planning: 'Planning', release: 'Release' } as const;
export const SKIP_STORY = 'Skip the story';
/** Home's first screen: the way to the facts. */
export const ABOUT_LINK = 'More about me';
/** What the picture of the thread shows, for readers who cannot see it. */
export const THREAD_FIGCAPTION =
  'One thread with a loop for every step in this build, in the order the steps ran. Each turn of the loop is one check, and the more problems it lists, the bigger the turn. Green turns passed or were followed by one that did, red ones have no later check that passed, and gold marks each result a human approved.';

/** The Work page's scene (work scene design); Oskari approved this wording on the design. */
export const SCENE_TEXT = {
  heading: 'Agents built this site. Here’s every check.',
  text: 'One agent writes, another looks for problems. It nearly always has something to say.',
  pick: 'Pick any loop to see what the checks found, and whether I approved the result.',
  /** Said instead of `pick` while the picture stands still. */
  listed: 'Every loop is listed below.',
  start: 'Open one loop',
  label: 'How this site was built',
  recordHeading: 'The full record',
  recordText:
    'Every step, finding, decision and approval as plain lists, with a link to each source file. It’s long, but it’s all there.',
  recordLink: 'Open the full record',
} as const;
/** How a step ended, as the scene's panel says it. */
export const OUTCOMES = {
  approved: 'A human approved the result.',
  planOnly: 'A human approved the plan first. The result moved on by itself.',
  notCheckedAgain: 'Fixed after the last check, and not checked again.',
  noFixRecorded: 'The last check found problems, and no fix is recorded.',
  movedOnAsSet: 'Moved on by itself. These steps were set to run without stopping.',
  movedOn: 'Moved on by itself.',
  waiting: 'Waiting for a human to look at it.',
  reopened: 'Approved earlier, then opened again.',
} as const;
/** The words the scene's script writes. */
export const SCENE_WORDS = {
  rail: 'Every loop, in order',
  loop: 'Loop',
  of: 'of',
  check: 'check',
  checks: 'checks',
  passed: 'Passed',
  passedWith: 'Passed, with',
  note: 'note',
  notes: 'notes',
  found: 'Found',
  notPassed: 'Did not pass',
  problem: 'problem',
  problems: 'problems',
  writer: 'Written by',
  lastPassed: 'last check passed',
  lastNotPassed: 'last check did not pass',
  approved: 'result approved',
  /** What the marks on the rail mean. */
  key: {
    ok: 'Passed',
    fixed: 'Passed later',
    open: 'No later pass',
    gold: 'Approved',
  },
  review: 'Read the review',
  previous: 'Previous',
  next: 'Next loop',
  whole: 'Whole build',
  pause: 'Pause',
  play: 'Play',
  knots: {
    orchestrator: 'Orchestrator',
    'product-lead': 'Product reviewer',
    'architecture-reviewer': 'Architecture reviewer',
    developer: 'Developer',
    record: 'Shared record',
    oskari: 'Human',
  },
} as const;

export const CHART_FIGCAPTION =
  'Decisions and findings, added up step by step across the build, with its phases shaded.';
/** The chart's lines, by their class. */
export const CHART_KEY = [
  ['raised', 'Findings'],
  ['decisions', 'Decisions'],
] as const;
export const CHART_MARKER_LABEL = 'this step';
export const AGENT_GRAPH_FIGCAPTION =
  'The orchestrator directs each agent and writes the shared record; each agent reads the parts of the record it needs.';
export const GENERAL_AGENT_GRAPH_FIGCAPTION =
  'An orchestrator directs a lead agent, a reviewer agent and a developer agent; it writes a shared record that each of them reads.';
export const GENERAL_LOOP_FIGCAPTION =
  'One loop: an agent writes, a reviewer agent verifies, a problem found is fixed and verified again, then a human reviews it and the next loop starts.';

/** The links at the top of the full record. */
export const RECORD_SECTIONS = [
  { label: 'Agent graph', href: '#agent-graph' },
  { label: 'Loops', href: '#loop' },
  { label: 'Timeline', href: '#timeline' },
  { label: 'Review findings', href: '#findings' },
  { label: 'Back to Work', href: '/work/' },
] as const;

/** The build warning for a label cut to fit its diagram (BR1.6). */
export function labelCut(page: string, label: string): string {
  return `diagrams: ${page}: label cut to fit: ${label}`;
}

// Fixed page descriptions (the `<meta name="description">` of each page).
export const DESCRIPTIONS = {
  guides: 'Guides on how the work is split and checked, and shorter notes from practice.',
  work: 'Every check behind this site, loop by loop, and how Oskari thinks about building with agents.',
  record:
    'How this site was built, step by step, with every count linked to the record it came from.',
  about: 'Who Oskari is, what they work on and how to reach them.',
  notFound: 'There is nothing at this address.',
} as const;

/** Every general-facing string: they must use no AI-DLC term (U4's term list). */
export const GENERAL_FACING: readonly string[] = [
  HOME_HERO_FALLBACK,
  HOME_HERO_LINK,
  NOT_FOUND_TITLE,
  NOT_FOUND_TEXT,
  GO_HOME,
  READ_GUIDES,
  NO_NOTES,
  ...Object.values(DESCRIPTIONS),
  // U6's Home-facing words.
  EVERY_LOOP_SUMMARY,
  FIX_NOT_RECORDED,
  MOVED_ON,
  REOPENED_LINE,
  NO_LOOPS_YET,
  ...Object.values(LOOP_NUMBER_LABELS),
  ...Object.values(PASS_WORDS),
  ...Object.values(THREAD_WORDS),
  ...Object.values(THREAD_PARTS),
  SKIP_STORY,
  ABOUT_LINK,
  THREAD_FIGCAPTION,
  ...Object.values(SCENE_TEXT),
  ...Object.values(OUTCOMES),
  ...Object.values(SCENE_WORDS).filter((text) => typeof text === 'string'),
  ...Object.values(SCENE_WORDS.knots),
  ...Object.values(SCENE_WORDS.key),
  GENERAL_AGENT_GRAPH_FIGCAPTION,
  GENERAL_LOOP_FIGCAPTION,
];
