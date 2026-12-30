import type { Notice, Parsed } from '../../src/lib/receipts/errors.ts';
import type { Decision } from '../../src/lib/receipts/schema.ts';
import { scrubText } from '../../src/lib/receipts/scrub.ts';

/**
 * The questions parser (R-02 to R-04; TS-7). Pure: it gets the file text and
 * its repo-relative path and never throws. Only question titles, chosen
 * option texts and written answers reach the export, each scrubbed.
 */

const SECTION = /^## Q\d+\.\s+(.*)$/;
const ANSWER = /^\[Answer\]:(.*)$/;
const TITLE_TAG = /^\[[^\]]*\]\s*/;
const LETTERS = /^([A-W](?:\s*,\s*[A-W])*)\s*(.*)$/;
const OTHER = /^X(?:\.|\s|$)\s*(.*)$/;

interface Section {
  title: string;
  lines: string[];
}

function sections(text: string): Section[] {
  const result: Section[] = [];
  let current: Section | undefined;
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    const start = SECTION.exec(line);
    if (start !== null) {
      current = { title: (start[1] ?? '').trim(), lines: [] };
      result.push(current);
    } else if (line.startsWith('## ')) {
      current = undefined;
    } else if (current !== undefined) {
      current.lines.push(line);
    }
  }
  return result;
}

function optionText(section: Section, letter: string): string {
  const prefix = `${letter}. `;
  const line = section.lines.find((candidate) => candidate.startsWith(prefix));
  return line === undefined ? letter : line.slice(prefix.length).trim();
}

/** The parenthesis after the letters: `recommended` and the note (R-04). */
function readParenthesis(rest: string): { recommended: boolean; note: string | null } | undefined {
  if (rest === '') {
    return { recommended: false, note: null };
  }
  const match = /^\((.*)\)\s*$/.exec(rest);
  if (match === null) {
    return undefined;
  }
  const inside = (match[1] ?? '').trim();
  if (/^recommended\b/i.test(inside)) {
    const note = inside.replace(/^recommended\b[\s:;,.-]*/i, '').trim();
    return { recommended: true, note: note === '' ? null : scrubText(note) };
  }
  return { recommended: false, note: inside === '' ? null : scrubText(inside) };
}

function decide(section: Section, answer: string, questionsPath: string): Decision {
  const question = scrubText(section.title.replace(TITLE_TAG, '').trim());
  const letters = LETTERS.exec(answer);
  if (letters !== null) {
    const parenthesis = readParenthesis((letters[2] ?? '').trim());
    if (parenthesis !== undefined) {
      const chosen = (letters[1] ?? '').split(',').map((letter) => letter.trim());
      return {
        question,
        letters: chosen,
        choice: scrubText(chosen.map((letter) => optionText(section, letter)).join('; ')),
        recommended: parenthesis.recommended,
        note: parenthesis.note,
        questionsPath,
      };
    }
  }
  const other = OTHER.exec(answer);
  if (other !== null) {
    return {
      question,
      letters: ['X'],
      choice: scrubText((other[1] ?? '').trim()),
      recommended: false,
      note: null,
      questionsPath,
    };
  }
  return {
    question,
    letters: [],
    choice: scrubText(answer),
    recommended: false,
    note: null,
    questionsPath,
  };
}

/**
 * `parseQuestions(text, path)`: one decision per question section whose first
 * anchored `[Answer]:` line has text. A mid-line `[Answer]:`, an answer
 * outside every section (`## Plan Approval` included) and an empty answer
 * give no decision. A section with no answer line gives a notice.
 */
export function parseQuestions(text: string, path: string): Parsed<Decision[]> {
  const result: Decision[] = [];
  const notices: Notice[] = [];
  for (const section of sections(text)) {
    const answerLine = section.lines.find((line) => ANSWER.test(line));
    if (answerLine === undefined) {
      notices.push({
        path,
        reason: `question "${scrubText(section.title)}" has no [Answer]: line`,
      });
      continue;
    }
    const answer = (ANSWER.exec(answerLine)?.[1] ?? '').trim();
    if (answer !== '') {
      result.push(decide(section, answer, path));
    }
  }
  return { result, notices };
}
