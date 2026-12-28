import { AUDIT_MISSING, couldNotCheck, EXPORT_STALE } from '../copy.ts';
import { errorText } from '../text.ts';
import type { ItemCheck, Staleness } from '../types.ts';

function messages(staleness: Staleness): string[] {
  switch (staleness.kind) {
    case 'current':
      return [];
    case 'stale':
      return [EXPORT_STALE];
    case 'audit-missing':
      return [AUDIT_MISSING];
    case 'error':
      return [couldNotCheck(errorText(staleness.error))];
  }
}

/** Item 8: the staleness taken before the check (u9 BR9.1). */
export const receiptsItem: ItemCheck = ({ staleness }) => ({
  problems: messages(staleness).map((message) => ({ place: '', message })),
  notes: [],
});
