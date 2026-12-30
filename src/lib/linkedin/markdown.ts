/**
 * The paste checklist, `out/linkedin.md` (u8 BR7.2, BR7.4, BR4.5, BR6.2,
 * BR1.7, NFR6.17; template in functional-spec "The checklist file"). Field
 * texts go into fences their own text cannot close; every organisation,
 * section name and Featured label outside a fence is made one line and
 * escaped. No image, HTML or link syntax is written. Pure.
 */

import { escapeText, oneLine } from '../text/markdown.ts';
import { sectionMark, sections, type Change, type Mark } from './changes.ts';
import {
  BY_HAND_HEADING,
  CHANGES_HEADING,
  COMPANY_LABEL,
  DATES_LABEL,
  DESCRIPTION_LABEL,
  FIELDS_HEADING,
  GENERATED_COMMENT,
  MANUAL_ITEMS,
  NOTHING_CHANGED,
  SITE_LABEL,
  TITLE,
  TITLE_LABEL,
  changeLine,
  changeMark,
  experienceFigures,
  featuredItem,
  headerLine,
  manualLine,
  removedLine,
  sectionHeading,
} from './copy.ts';
import type { ChecklistField } from './fields.ts';
import { figure } from './limits.ts';

export interface ChecklistInput {
  fields: readonly ChecklistField[];
  marks: ReadonlyMap<string, Mark>;
  changes: readonly Change[];
  markedAt: string | undefined;
  /** The featured pieces' titles, in Featured order; the site line comes first on its own. */
  featuredLabels: readonly string[];
}

/** One line of literal text for a heading or a list line (BR7.4). */
function literal(value: string): string {
  return escapeText(oneLine(value));
}

/** BR7.4: backticks one longer than the longest run in `text`, and at least three. */
export function fence(text: string): string {
  const longest = Math.max(0, ...Array.from(text.matchAll(/`+/g), (match) => match[0].length));
  const ticks = '`'.repeat(Math.max(3, longest + 1));
  return `${ticks}\n${text}\n${ticks}`;
}

function changesBlock(changes: readonly Change[]): string[] {
  if (changes.length === 0) {
    return [NOTHING_CHANGED];
  }
  const lines = changes.map((change) =>
    change.kind === 'removed'
      ? removedLine(literal(change.section))
      : changeLine({ ...change, section: literal(change.section) }),
  );
  return [lines.join('\n')];
}

function measuredFigure(field: ChecklistField | undefined): string {
  return field?.length === undefined || field.limit === undefined
    ? ''
    : figure(field.length, field.limit);
}

function experienceBlocks(members: readonly ChecklistField[], mark: string): string[] {
  const [title, company, dates, description] = members;
  const detail = experienceFigures(measuredFigure(description), measuredFigure(title));
  const heading = sectionHeading(literal(members[0]?.section ?? ''), detail, mark);
  const parts: [string, ChecklistField | undefined][] = [
    [TITLE_LABEL, title],
    [COMPANY_LABEL, company],
    [DATES_LABEL, dates],
    [DESCRIPTION_LABEL, description],
  ];
  return [heading, ...parts.flatMap(([label, field]) => [label, fence(field?.text ?? '')])];
}

function featuredBlocks(field: ChecklistField, labels: readonly string[], mark: string): string[] {
  const items = [SITE_LABEL, ...labels].map((label, index) =>
    featuredItem(index + 1, literal(label)),
  );
  return [sectionHeading(literal(field.section), '', mark), items.join('\n'), fence(field.text)];
}

function fieldBlocks(input: ChecklistInput): string[] {
  const blocks: string[] = [];
  for (const [group, members] of sections(input.fields)) {
    const mark = changeMark(sectionMark(members, input.marks));
    const first = members[0];
    if (first === undefined) {
      continue;
    }
    if (group.startsWith('experience/')) {
      blocks.push(...experienceBlocks(members, mark));
    } else if (group === 'featured') {
      blocks.push(...featuredBlocks(first, input.featuredLabels, mark));
    } else {
      blocks.push(sectionHeading(literal(first.section), measuredFigure(first), mark));
      blocks.push(fence(first.text));
    }
  }
  return blocks;
}

/** The whole checklist: blocks with one blank line between them and one final LF. */
export function renderChecklist(input: ChecklistInput): string {
  const blocks = [
    GENERATED_COMMENT,
    TITLE,
    headerLine(input.markedAt),
    CHANGES_HEADING,
    ...changesBlock(input.changes),
    FIELDS_HEADING,
    ...fieldBlocks(input),
    BY_HAND_HEADING,
    MANUAL_ITEMS.map(manualLine).join('\n'),
  ];
  return `${blocks.join('\n\n')}\n`;
}
