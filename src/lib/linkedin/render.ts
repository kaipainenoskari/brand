/**
 * The one render of the LinkedIn checklist (u8 W1; BR1.7, BR5.3, BR7.3,
 * NFR10.24, NFR10.25, NFR10.27). `render()` turns loaded brand data, the
 * writing and the snapshot into the fields, the changes, the by-hand items,
 * the Markdown and the problems. It reads no file, clock, environment or
 * commit, so the same inputs give the same bytes everywhere. U9 calls it.
 */

import type { LoadedBrandData } from '../brand/load.ts';
import type { LoadedWriting } from '../writing/load.ts';
import { featured } from '../writing/order.ts';
import { compare, type Change, type Mark } from './changes.ts';
import { MANUAL_ITEMS, type ManualItem } from './copy.ts';
import { buildFields, type ChecklistField } from './fields.ts';
import { renderChecklist } from './markdown.ts';
import { findProblems, type ChecklistProblem } from './problems.ts';
import type { SnapshotState } from './snapshot.ts';

export const OUT_FILES = {
  checklist: 'out/linkedin.md',
  snapshot: 'out/linkedin-published.json',
} as const;

/** Entity ChecklistField with its change mark (plan, Resolved contradiction 8). */
export type RenderedField = ChecklistField & { changed: Mark };

/** Entity RenderResult. */
export interface RenderResult {
  fields: RenderedField[];
  changes: Change[];
  manual: readonly ManualItem[];
  markdown: string;
  problems: ChecklistProblem[];
}

export function render(
  brand: LoadedBrandData,
  writing: LoadedWriting,
  snapshot: SnapshotState,
): RenderResult {
  const fields = buildFields(brand, writing);
  const { marks, changes } = compare(fields, snapshot);
  const problems = findProblems(brand, writing, fields);
  const featuredLabels = featured([...writing.guides, ...writing.notes]).map(
    (piece) => piece.title,
  );
  const markdown = renderChecklist({
    fields,
    marks,
    changes,
    markedAt: snapshot.kind === 'valid' ? snapshot.markedAt : undefined,
    featuredLabels,
  });
  return {
    fields: fields.map((field) => ({ ...field, changed: marks.get(field.fieldKey) ?? 'new' })),
    changes,
    manual: MANUAL_ITEMS,
    markdown,
    problems,
  };
}

/** Every CR LF becomes LF, so a Windows checkout compares like the render. */
export function normaliseNewlines(text: string): string {
  return text.replace(/\r\n/g, '\n');
}

/** BR7.3, BR5.3: a missing committed checklist, or one that differs once CR LF is LF, is stale. */
export function isStale(result: RenderResult, committed: string | undefined): boolean {
  return committed === undefined || normaliseNewlines(committed) !== result.markdown;
}
