/**
 * Counting rule, first version (functional-spec "Counting rule"): count the
 * stages marked done (`[x]`) in the `## Stage Progress` section of the build
 * record. Pure: text in, result out.
 */

export const SECTION_HEADING = '## Stage Progress';

/** `- [<box>] <slug> — <EXECUTE|SKIP>`; the dash is an em dash (U+2014). */
const STAGE_LINE = /^- \[([ x\-?RS])\] ([a-z0-9][a-z0-9-]*) — (EXECUTE|SKIP)$/;
const SECTION_END = /^## [^#]/;
const COMMENT_LINE = /^<!--.*-->$/;

export interface CountResult {
  count: number;
  errors: string[];
}

export function countDoneStages(recordText: string): CountResult {
  const lines = recordText.replace(/\r\n/g, '\n').split('\n');
  const start = lines.indexOf(SECTION_HEADING);
  if (start === -1) {
    return { count: 0, errors: [`Section "${SECTION_HEADING}" not found`] };
  }

  const errors: string[] = [];
  const seen = new Set<string>();
  let count = 0;

  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    if (SECTION_END.test(line)) {
      break;
    }
    const lineNumber = index + 1;
    if (line.trim() === '' || line.startsWith('### ') || COMMENT_LINE.test(line.trim())) {
      continue;
    }
    const match = STAGE_LINE.exec(line);
    if (match === null) {
      errors.push(`Line ${lineNumber}: malformed stage line: ${JSON.stringify(line)}`);
      continue;
    }
    const box = match[1];
    const slug = match[2] ?? '';
    if (seen.has(slug)) {
      errors.push(`Line ${lineNumber}: stage "${slug}" is listed more than once`);
      continue;
    }
    seen.add(slug);
    if (box === 'x') {
      count += 1;
    }
  }

  return { count, errors };
}
