import { educationRows, experienceRows } from '../../site/views/profile.ts';
import {
  BRAND_FILE,
  moreThanOne,
  nothingToCompare,
  README_NO_ENTRIES,
  rowMismatch,
  rowMissing,
  rowName,
  rowOutOfOrder,
  rowPartExtra,
  rowPartMissing,
  rowPartStray,
  rowUnknown,
  WHAT,
} from '../copy.ts';
import { normalise, quote } from '../text.ts';
import type { ItemCheck, ItemProblem, RowFacts } from '../types.ts';
import { isMissing, need, needPage } from './need.ts';

const PARTS = ['title', 'subtitle', 'dates', 'summary'] as const;
type Part = (typeof PARTS)[number];
type ExpectedRow = Pick<RowFacts, 'kind' | 'id'> & Record<Part, string | null>;

const nameOf = (row: Pick<RowFacts, 'kind' | 'id'>) => rowName(row.kind, quote(row.id));

/** One row's parts. A null expected part, such as an education summary, must not be there. */
function partProblems(expected: ExpectedRow, found: RowFacts): string[] {
  const name = nameOf(expected);
  return PARTS.flatMap((part) => {
    const want = expected[part];
    const [first, ...more] = found[part];
    if (want === null) {
      return first === undefined ? [] : [rowPartStray(name, part)];
    }
    if (first === undefined) {
      return [rowPartMissing(name, part)];
    }
    if (more.length > 0) {
      return [rowPartExtra(name, part)];
    }
    return normalise(first) === normalise(want)
      ? []
      : [rowMismatch(name, part, quote(first), quote(want))];
  });
}

/** Item 2: every experience and education entry on About, in order (u9 BR3.1 to BR3.3). */
export const entriesItem: ItemCheck = (inputs) => {
  const { data } = need(inputs.brand);
  const about = needPage(need(inputs.pages), '/about');
  const notes = [README_NO_ENTRIES];
  const problems: ItemProblem[] = [];
  if (data.experience.length === 0) {
    problems.push({ place: BRAND_FILE, message: nothingToCompare(WHAT.experience) });
  }
  if (data.education.length === 0) {
    problems.push({ place: BRAND_FILE, message: nothingToCompare(WHAT.education) });
  }
  if (isMissing(about)) {
    return { problems: [...problems, about], notes };
  }

  const expected: ExpectedRow[] = [
    ...experienceRows(data).map((row) => ({ ...row, kind: 'experience' as const })),
    ...educationRows(data).map((row) => ({ ...row, kind: 'education' as const })),
  ];
  const add = (message: string) => problems.push({ place: about.file, message });

  // The first row of each name is compared; a second one is a problem of its own.
  const found = new Map<string, RowFacts>();
  for (const row of about.rows) {
    const name = nameOf(row);
    if (found.has(name)) {
      add(moreThanOne(name));
    } else {
      found.set(name, row);
    }
  }
  const names = expected.map(nameOf);
  for (const name of found.keys()) {
    if (!names.includes(name)) {
      add(rowUnknown(name));
    }
  }
  const onPage = [...found.keys()].filter((name) => names.includes(name));
  names
    .filter((name) => found.has(name))
    .forEach((name, index) => {
      if (onPage[index] !== name) {
        add(rowOutOfOrder(name));
      }
    });
  for (const row of expected) {
    const shown = found.get(nameOf(row));
    if (shown === undefined) {
      add(rowMissing(nameOf(row)));
    } else {
      partProblems(row, shown).forEach(add);
    }
  }
  return { problems, notes };
};
