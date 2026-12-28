/**
 * The changes list of the checklist (u8 BR3.2, BR4.1 to BR4.4, NFR11.16;
 * FR8.3, FR8.4): each field compared with the snapshot by key on its exact
 * text, one Change per section that is not the same, and one per experience
 * entry the snapshot has but brand data no longer does. Pure.
 */

import { PART_NAMES } from './copy.ts';
import type { ChecklistField } from './fields.ts';
import type { SnapshotState } from './snapshot.ts';

export type Mark = 'new' | 'changed' | 'same';

/** Entity Change. For a removed entry, `section` is the snapshot's company text (or the id). */
export interface Change {
  section: string;
  kind: 'new' | 'changed' | 'removed';
  parts?: string[];
}

const EXPERIENCE_KEY = /^experience\/([^/]+)\/([^/]+)$/;

/** The section a field belongs to: its key, or `experience/<id>` for an experience part. */
export function groupOf(fieldKey: string): string {
  const match = EXPERIENCE_KEY.exec(fieldKey);
  return match === null ? fieldKey : `experience/${match[1] ?? ''}`;
}

/** The fields grouped by section, in checklist order. */
export function sections(fields: readonly ChecklistField[]): Map<string, ChecklistField[]> {
  const groups = new Map<string, ChecklistField[]>();
  for (const field of fields) {
    const group = groupOf(field.fieldKey);
    groups.set(group, [...(groups.get(group) ?? []), field]);
  }
  return groups;
}

function partOf(fieldKey: string): string | undefined {
  return EXPERIENCE_KEY.exec(fieldKey)?.[2];
}

/** BR4.1: new when the key is missing, changed when the text differs, same otherwise. */
function markOf(field: ChecklistField, snapshot: SnapshotState): Mark {
  if (snapshot.kind === 'absent') {
    return 'new';
  }
  const before = snapshot.fields.get(field.fieldKey);
  if (before === undefined) {
    return 'new';
  }
  return before === field.text ? 'same' : 'changed';
}

/**
 * BR4.2, BR4.5: a section is new when all its fields are new, the same when
 * all are the same (undefined), and changed otherwise. The changes list and
 * the section headings both use this, so they always say the same word.
 */
export function sectionMark(
  members: readonly ChecklistField[],
  marks: ReadonlyMap<string, Mark>,
): 'new' | 'changed' | undefined {
  const own = members.map((field) => marks.get(field.fieldKey) ?? 'new');
  if (own.every((mark) => mark === 'same')) {
    return undefined;
  }
  return own.every((mark) => mark === 'new') ? 'new' : 'changed';
}

/** BR4.2: one section's Change, or undefined when every field is the same. */
function sectionChange(
  members: readonly ChecklistField[],
  marks: ReadonlyMap<string, Mark>,
): Change | undefined {
  const kind = sectionMark(members, marks);
  const section = members[0]?.section ?? '';
  if (kind !== 'changed') {
    return kind === undefined ? undefined : { section, kind };
  }
  const differing = members
    .filter((field) => marks.get(field.fieldKey) !== 'same')
    .map((field) => partOf(field.fieldKey))
    .filter((part): part is string => part !== undefined);
  const parts = PART_NAMES.filter((name) => differing.includes(name));
  return parts.length === 0 ? { section, kind: 'changed' } : { section, kind: 'changed', parts };
}

/** BR4.3: snapshot entries brand data no longer has, in snapshot key order. */
function removedEntries(fields: readonly ChecklistField[], snapshot: SnapshotState): Change[] {
  if (snapshot.kind === 'absent') {
    return [];
  }
  const present = new Set(fields.map((field) => groupOf(field.fieldKey)));
  const seen = new Set<string>();
  const removed: Change[] = [];
  for (const key of snapshot.fields.keys()) {
    const group = groupOf(key);
    const id = EXPERIENCE_KEY.exec(key)?.[1];
    if (id === undefined || present.has(group) || seen.has(group)) {
      continue;
    }
    seen.add(group);
    const company = snapshot.fields.get(`${group}/company`);
    removed.push({ section: company ?? id, kind: 'removed' });
  }
  return removed;
}

/**
 * The field marks and the changes list: sections in checklist order, removed
 * entries after the last experience section and before Featured. An empty
 * list means "Nothing changed" (BR4.4).
 */
export function compare(
  fields: readonly ChecklistField[],
  snapshot: SnapshotState,
): { marks: ReadonlyMap<string, Mark>; changes: Change[] } {
  const marks = new Map(fields.map((field) => [field.fieldKey, markOf(field, snapshot)]));
  const changes: Change[] = [];
  const removed = removedEntries(fields, snapshot);
  for (const [group, members] of sections(fields)) {
    if (group === 'featured') {
      changes.push(...removed.splice(0));
    }
    const change = sectionChange(members, marks);
    if (change !== undefined) {
      changes.push(change);
    }
  }
  changes.push(...removed);
  return { marks, changes };
}
