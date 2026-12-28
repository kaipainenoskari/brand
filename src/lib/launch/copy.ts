/**
 * Every fixed word the launch check prints (u9 functional-spec "Messages" and
 * "The by-hand list"; NFR7.9). Values that come from a file are cleaned and
 * cut by the caller, with `quote` from `text.ts`. This text is never public,
 * so the file is not on its own content review list. Pure.
 */

// The report's fixed parts: plain ASCII, no colour (NFR2.11).
export const STATUS = { pass: 'PASS', fail: 'FAIL', byHand: 'BY HAND' } as const;
export const BOX = '[ ]';
export const INDENT = { problem: '        ', byHand: '  ' } as const;
export const REPORT_HEADING = 'Launch check';
export const BY_HAND_HEADING = 'By hand (these never fail the check)';
export const NOTE_LABEL = 'note: ';

export function summary(passed: number, toConfirm: number): string {
  return `Launch check: ${passed} of 8 automatic items pass; ${toConfirm} by-hand items to confirm`;
}

/** Added to the summary only when all eight items pass (BR10.2). */
export const READY = '. Ready once the by-hand items are done.';

/** The item names, in number order (entities CheckItem). */
export const ITEM_NAMES = [
  'Identity line and current role match',
  'Experience and education entries match',
  'Every claim links to its proof',
  'Site, GitHub profile and LinkedIn link to each other',
  'No untraceable number, enough receipts',
  'Guides and Work link both ways; guides stand alone',
  'Nothing left in draft',
  'Receipts are current',
] as const;

// Stop lines (BR1.4, BR1.6).
export const CHECK_FAILED =
  'Launch check stopped: bun run check failed. Fix it and run bun run launch again.';
export const INTERRUPTED = 'Launch check interrupted';
export function noOptions(argument: string): string {
  return `Launch check takes no options: '${argument}'`;
}
export function launchFailed(message: string): string {
  return `Launch check failed: ${message}`;
}

// Any item (BR1.5, BR1.8).
export function couldNotCheck(message: string): string {
  return `could not check: ${message}`;
}
export const PAGE_MISSING = 'page not built or not readable';
export function nothingToCompare(what: string): string {
  return `nothing to compare: no ${what}`;
}
export function mismatch(what: string, found: string, expected: string): string {
  return `${what} is '${found}', expected '${expected}'`;
}
/** A line, link or part that is not there. */
export function notFound(what: string): string {
  return `${what} not found`;
}
export function moreThanOne(what: string): string {
  return `more than one ${what}`;
}
export function draftLink(what: string, path: string): string {
  return `${what} is a draft (${path})`;
}

/** Where a brand data problem is. */
export const BRAND_FILE = 'src/data/brand.yaml';
export const EVERY_PAGE = 'on every page';
/** Stands in for a brand data value that did not load. */
export const UNKNOWN = 'unknown';

// What a line names.
export const WHAT = {
  identityLine: 'identity line',
  nowLine: 'Now line',
  name: 'name',
  bio: 'bio',
  website: 'website',
  claims: 'claims',
  experience: 'experience entries',
  education: 'education entries',
  numbers: 'shown numbers',
  guides: 'guides',
  inThisBuild: '"In this build" heading',
} as const;
export const LINK = {
  github: 'GitHub link',
  linkedin: 'LinkedIn link',
  site: 'site link',
} as const;

// Item 1 (BR2.2 to BR2.5).
export const NO_CURRENT_POSITION = 'no current position: every experience entry has an end date';
export function identityByHand(currentRole: string): string {
  return `Confirm on LinkedIn: the headline is the identity line, and the current position's title is '${currentRole}'`;
}

// Item 2 (BR3.1 to BR3.3).
type RowKind = 'experience' | 'education';
/** `experience smartly dates`, or `experience smartly` without a part. */
export function rowName(kind: RowKind, id: string, part = ''): string {
  return `${kind} ${id}${part === '' ? '' : ` ${part}`}`;
}
/** `experience smartly: dates are '...', expected '...'` (functional-spec "Layout"). */
export function rowMismatch(name: string, part: string, found: string, expected: string): string {
  return `${name}: ${part} ${part === 'dates' ? 'are' : 'is'} '${found}', expected '${expected}'`;
}
export function rowPartMissing(name: string, part: string): string {
  return `${name}: ${part} not found`;
}
export function rowPartExtra(name: string, part: string): string {
  return `${name}: more than one ${part}`;
}
export function rowPartStray(name: string, part: string): string {
  return `${name}: ${part} is not in brand data`;
}
export function rowMissing(name: string): string {
  return `${name} is missing`;
}
export function rowUnknown(name: string): string {
  return `${name} is not in brand data`;
}
export function rowOutOfOrder(name: string): string {
  return `${name} is out of order`;
}
export const README_NO_ENTRIES = 'README: not in the README, by design (it mirrors Home)';
export const ENTRIES_BY_HAND =
  'Confirm on LinkedIn: each experience section matches out/linkedin.md, and education matches the About page';

// Item 3 (BR4.1 to BR4.3).
export function claimLink(id: string, part = 'link'): string {
  return `claim ${id} ${part}`;
}
export function claimPageMissing(id: string, page: string): string {
  return `claim ${id} links to ${page}: ${PAGE_MISSING}`;
}
export function claimAnchorMissing(id: string, target: string): string {
  return `claim ${id} links to ${target}, which has no such anchor`;
}
export function readmeClaimMissing(id: string): string {
  return `README claim ${id} not found`;
}
export function readmeClaimNoLink(id: string): string {
  return `README claim ${id} has no link`;
}
export const CLAIMS_BY_HAND =
  'Confirm on LinkedIn: About makes no claim the site does not back, and Featured links to the site';

// Item 4 (BR5.1 to BR5.4).
export function noContactLink(label: string): string {
  return `no ${label} link in Contact`;
}
export function linksByHand(site: string, github: string): string {
  return `Confirm on LinkedIn: contact info lists the site '${site}' and GitHub '${github}'`;
}

// Item 5 (BR6.2).
export const SHOWN_NOT_FRESH = "shown numbers not from this run's build";

// Item 6 (BR7.1 to BR7.4).
export function noWorkLink(target: string): string {
  return `no link to ${target}`;
}
export function noGuideLink(section: string, target: string): string {
  return `section ${section} has no link back to ${target}`;
}
export function termInGeneral(line: number, term: string): string {
  return `line ${line}: AI-DLC term '${term}' in the general part`;
}
export function brokenLink(href: string): string {
  return `link '${href}' in "In this build" does not lead to a built page or anchor`;
}
export function notHttps(href: string): string {
  return `link '${href}' in "In this build" is not https`;
}
export const WORKED_STEPS_NOTE = 'worked steps: proved by bun run check';

// Item 7 (BR8.1 to BR8.3).
export function draftAt(path: string): string {
  return `draft at ${path}`;
}
export const PHOTO_MISSING = 'photo missing';
export const PIECE_DRAFT = 'draft: true';
export const NO_SOURCES = 'no sources';
export function guidesPublished(count: number): string {
  return `${count} guides published; launch needs 2`;
}
export function notesPublished(count: number): string {
  return `${count} notes published; launch needs 3`;
}

// Item 8 (BR9.1).
export const EXPORT_STALE = 'receipts: export is stale; run bun run receipts, then commit';
export const AUDIT_MISSING = "receipts: audit log not found; the export can't be checked";

// The README parts launch reads (U7's words, kept in step by copy.test.ts).
export const README_HEADINGS = { proof: 'The proof', now: 'Now', contact: 'Contact' } as const;
export const README_LABELS = { linkedin: 'LinkedIn', site: 'Site' } as const;

// The by-hand list (BR11.1, BR11.2).
export const GROUP_TITLES = {
  linkedin: 'LinkedIn',
  announcing: 'Before announcing',
  content: 'Content review',
  housekeeping: 'Housekeeping',
} as const;

export function sectionByHand(section: string): string {
  return `${section} matches out/linkedin.md`;
}
export function sectionsNotListed(message: string): string {
  return `LinkedIn sections could not be listed: ${message}`;
}
export const LINKEDIN_LINKS = 'LinkedIn links to the site and to GitHub.';

export const BEFORE_ANNOUNCING: readonly string[] = [
  'Publish the GitHub profile (profile workflow, from main) after the last content change, and check the live profile shows out/github/README.md.',
  'Do GitHub publish runs 2 to 6 (NFR10.23): real token; read-only Contents token (must stop at the push check; note a 3xx answer if one comes); token without Profile write (must stop at the probe); a start from another branch (must not reach publish).',
  'Paste out/linkedin.md into LinkedIn, run bun run linkedin:published, commit both files and push with check.yml green.',
  "Confirm the four limits and how an emoji is counted in LinkedIn's profile editor, and update the notes in src/lib/linkedin/limits.ts.",
];

/** What each content review entry is read for (functional-spec "The by-hand list"). */
export const CONTENT_REVIEW_GUIDE =
  'Read each for C-01 to C-04, C-06, NFR7 and NFR13: no unpublished thesis detail, the talk source credited, no client identity, no Smartly internal names, numbers or customers, every claim about this build backed by the record, no vendor product named as "the" way.';

export interface ReviewEntry {
  /** The files and folders the entry names; each must exist (NFR7.9). */
  paths: readonly string[];
  text: string;
}

export const CONTENT_REVIEW: readonly ReviewEntry[] = [
  {
    paths: ['src/data/brand.yaml'],
    text: 'Read src/data/brand.yaml: the job title is "Software Engineer", and profile.currentRole is a bare title equal to the ongoing entry\'s role and the README Now block.',
  },
  {
    paths: ['src/content/guides', 'src/content/notes'],
    text: 'Read the guides and notes in src/content/guides and src/content/notes.',
  },
  {
    paths: ['src/data/home-story.yaml'],
    text: 'Read src/data/home-story.yaml, and rewrite the scroll story in your own words.',
  },
  {
    paths: ['src/data/step-lines.yaml'],
    text: 'Read src/data/step-lines.yaml, and replace its placeholder wording.',
  },
  {
    paths: ['src/pages/', 'src/components/', 'src/layouts/', 'src/lib/site/copy.ts'],
    text: 'Read the headings and labels in src/pages/, src/components/ and src/layouts/, and the fixed text in src/lib/site/copy.ts.',
  },
  {
    paths: ['src/lib/diagrams/general.ts'],
    text: "Read src/lib/diagrams/general.ts (the general diagrams' words).",
  },
  { paths: ['src/lib/github/copy.ts'], text: 'Read src/lib/github/copy.ts.' },
  {
    paths: ['src/lib/linkedin/copy.ts', 'src/lib/linkedin/limits.ts'],
    text: 'Read src/lib/linkedin/copy.ts and src/lib/linkedin/limits.ts.',
  },
];

export function deleteLeftovers(paths: readonly string[]): string {
  return `Delete leftover temporary files: ${paths.join(', ')}`;
}
export const NO_LEFTOVERS = 'No leftover temporary files in out/';
export function leftoversNotListed(message: string): string {
  return `Leftover temporary files in out/ could not be listed: ${message}`;
}
export const FAVICON =
  'Decide on a favicon and robots.txt (open since U5), or leave them to the Operation phase.';
export const TAG = 'Tag the launch commit by hand and push the tag.';
