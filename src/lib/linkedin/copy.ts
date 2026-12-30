/**
 * Every fixed word the LinkedIn checklist prints or writes (u8 functional-spec
 * "Messages", "The checklist file"; BR6.2, NFR7.7): problems, command lines,
 * broken-snapshot reasons, the checklist's headings and the by-hand list. The
 * limit notes in `limits.ts` are the only other fixed text. Both files are on
 * the U9 content review list. Pure.
 */

import type { Change } from './changes.ts';

// Problems (BR6.1).

export function draftProblem(path: string): string {
  return `brand data ${path} is a draft`;
}

export function siteAddressProblem(value: string): string {
  return `brand data profile.links.site must be the site's address only, like https://example.test (found ${value})`;
}

export function pieceDraftProblem(file: string): string {
  return `${file} is marked featured but is a draft`;
}

/** `where` is the section, plus the part for an experience field; the numbers are already grouped. */
export function overLimitProblem(
  where: string,
  length: string,
  limit: string,
  over: string,
): string {
  return `${where} is over LinkedIn's limit: ${length} / ${limit} (OVER LIMIT by ${over})`;
}

export function roleMismatchProblem(
  organisation: string,
  currentRole: string,
  role: string,
): string {
  return `experience ${organisation}: title "${currentRole}" (profile.currentRole) differs from its role "${role}" on the About page`;
}

export const NO_CURRENT_POSITION =
  'profile.currentRole has no current position: every experience entry has an end date';

// Command lines (W2 to W4).

export function warningLine(problem: string): string {
  return `linkedin: warning: ${problem}`;
}

export function renderDone(warnings: number): string {
  return `linkedin: wrote out/linkedin.md (${warnings} warning(s))`;
}

export const CHECK_STALE =
  'linkedin: out/linkedin.md is out of date; run bun run linkedin and commit it';

export function checkPassed(warnings: number): string {
  return `linkedin:check: out/linkedin.md is up to date (${warnings} warning(s))`;
}

export function loaderFailure(message: string): string {
  return `linkedin: ${message}`;
}

export function brokenSnapshot(reason: string): string {
  return `linkedin: out/linkedin-published.json cannot be used: ${reason}. Restore it from git; nothing was written.`;
}

export function refused(problems: number): string {
  return `linkedin: refusing to mark published: ${problems} problem(s)`;
}

/** One problem under the refusal line (security-design Assumption 2). */
export function refusedProblemLine(problem: string): string {
  return `linkedin: ${problem}`;
}

export const NOTHING_WRITTEN = 'Nothing written.';

export function nothingChanged(markedAt: string): string {
  return `linkedin: nothing changed since ${markedAt}; snapshot kept`;
}

export function marked(markedAt: string, fields: number): string {
  return `linkedin: marked published on ${markedAt} (${fields} field(s)); commit out/linkedin-published.json and out/linkedin.md together`;
}

export function snapshotWriteFailed(reason: string): string {
  return `linkedin: cannot write out/linkedin-published.json (${reason}). Nothing written.`;
}

export function checklistWriteFailedAfterSnapshot(reason: string): string {
  return `linkedin: snapshot written, but cannot write out/linkedin.md (${reason}). Run bun run linkedin before you commit.`;
}

export function cannotWriteChecklist(reason: string): string {
  return `linkedin: cannot write out/linkedin.md (${reason})`;
}

export function unknownOption(option: string): string {
  return `linkedin: unknown option ${option}`;
}

// Broken-snapshot reasons (BR3.3, security-design "Reading and validation").

export function cannotRead(code: string): string {
  return `cannot read (${code})`;
}

export const NOT_JSON = 'not valid JSON';

/** `found` is `nothing` or the value's `JSON.stringify`. */
export function versionMustBe1(found: string): string {
  return `version must be 1 (found ${found})`;
}

export const FOUND_NOTHING = 'nothing';

export const MARKED_AT_NOT_DATE = 'markedAt must be a date YYYY-MM-DD';

export function unknownKey(key: string): string {
  return `unknown key ${key}`;
}

/** Added in Code Generation (security-design Assumption 1). */
export const FIELDS_NOT_OBJECT = 'fields must be an object of texts';

export function fieldNotText(key: string): string {
  return `fields.${key} must be text`;
}

export function unknownFieldKey(key: string): string {
  return `unknown field key ${key}`;
}

// The checklist file (BR7.2, BR7.4, template in functional-spec).

export const GENERATED_COMMENT =
  '<!-- Generated from brand data by bun run linkedin. Edits here are overwritten. -->';

export const TITLE = '# LinkedIn update';

export function headerLine(markedAt: string | undefined): string {
  return `Built from brand data by bun run linkedin. Last marked published: ${markedAt ?? 'never'}`;
}

export const CHANGES_HEADING = '## What changed since the last publish';
export const FIELDS_HEADING = '## Fields';
export const BY_HAND_HEADING = '## By hand';
export const NOTHING_CHANGED = 'Nothing changed';

export const HEADLINE = 'Headline';
export const ABOUT = 'About';
export const FEATURED = 'Featured';

export function experienceSection(organisation: string): string {
  return `Experience: ${organisation}`;
}

export const TITLE_LABEL = 'Title:';
export const COMPANY_LABEL = 'Company:';
export const DATES_LABEL = 'Dates:';
export const DESCRIPTION_LABEL = 'Description:';

/** The part names an experience changes line lists, in this order (BR4.2). */
export const PART_NAMES = ['title', 'company', 'dates', 'description'] as const;

/** The part names the over-limit problem uses for an experience field. */
export const TITLE_PART = 'title';
export const DESCRIPTION_PART = 'description';

export const SITE_LABEL = 'Site';
export const PRESENT = 'present';

/** The dates field: `<start> – <end>`, with an en dash and a space on each side (BR1.4). */
export function datesText(start: string, end: string): string {
  return `${start} – ${end}`;
}

/** ` OVER LIMIT by <n>`, after a figure (BR2.4); `n` is already grouped. */
export function overLimitMark(over: string): string {
  return ` OVER LIMIT by ${over}`;
}

/** ` - new` or ` - changed` at the end of a section heading (BR4.5). */
export function changeMark(kind: 'new' | 'changed' | undefined): string {
  return kind === undefined ? '' : ` - ${kind}`;
}

/** `### [ ] <section>   <detail><mark>`; `detail` is left out when empty. */
export function sectionHeading(section: string, detail: string, mark: string): string {
  return `### [ ] ${section}${detail === '' ? '' : `   ${detail}`}${mark}`;
}

/** The experience heading's two figures: description first, then title (BR2.3). */
export function experienceFigures(description: string, title: string): string {
  return `description ${description} · title ${title}`;
}

/** One line of the Featured list: `1. Site`, `2. <title>`. */
export function featuredItem(position: number, label: string): string {
  return `${position}. ${label}`;
}

/** One changes line for a new or changed section; `section` is already escaped. */
export function changeLine(change: Pick<Change, 'section' | 'kind' | 'parts'>): string {
  const parts =
    change.parts === undefined || change.parts.length === 0 ? '' : ` (${change.parts.join(', ')})`;
  return `- ${change.section}: ${change.kind}${parts}`;
}

/** BR4.3: an entry left on LinkedIn; `company` is already one line and escaped. */
export function removedLine(company: string): string {
  return `- ${experienceSection(company)}: removed - delete it on LinkedIn by hand`;
}

// By hand (BR6.2).

/** Entity ManualItem: one fixed by-hand step. */
export interface ManualItem {
  key: 'photo' | 'banner' | 'pinned' | 'contact';
  label: string;
  note?: string;
}

export const MANUAL_ITEMS: readonly ManualItem[] = [
  { key: 'photo', label: 'Photo' },
  { key: 'banner', label: 'Banner' },
  { key: 'pinned', label: 'GitHub pinned repositories' },
  { key: 'contact', label: 'Contact info', note: "email in LinkedIn's own field, never in About" },
];

export function manualLine(item: ManualItem): string {
  return `- [ ] ${item.label}${item.note === undefined ? '' : `: ${item.note}`}`;
}
