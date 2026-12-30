import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseQuestions } from '../../scripts/receipts/decisions.ts';

const R = 'tests/fixtures/record';

function parseFixture(relative: string) {
  const path = `${R}/${relative}`;
  return parseQuestions(readFileSync(path, 'utf8'), path);
}

describe('parseQuestions over the intent-capture fixture (R-02 to R-04)', () => {
  const path = `${R}/ideation/intent-capture/intent-capture-questions.md`;
  const { result, notices } = parseFixture('ideation/intent-capture/intent-capture-questions.md');

  it('gives one decision per answered question, ignoring the opening text and Plan Approval', () => {
    expect(result.map((decision) => decision.question)).toEqual([
      'What is the goal',
      'Which channels',
      'Contact address',
      'A free-text question',
    ]);
    expect(notices).toEqual([]);
  });

  it('reads a recommended single letter', () => {
    expect(result[0]).toEqual({
      question: 'What is the goal',
      letters: ['A'],
      choice: 'Ship a site (recommended)',
      recommended: true,
      note: null,
      questionsPath: path,
    });
  });

  it('joins several letters and keeps the default note; the mid-line answer is never read', () => {
    expect(result[1]).toMatchObject({
      letters: ['A', 'B', 'D'],
      choice: 'GitHub; LinkedIn; Email',
      recommended: true,
      note: 'Oskari said "let\'s continue" without picking, so the default was taken',
    });
  });

  it('takes the text of an X answer with the email in the (at) form', () => {
    expect(result[2]).toMatchObject({
      letters: ['X'],
      choice: 'Write to someone(at)example.org instead',
      recommended: false,
      note: null,
    });
    expect(JSON.stringify(result)).not.toContain('@');
  });

  it('takes free text whole', () => {
    expect(result[3]).toMatchObject({
      letters: [],
      choice: 'We keep it small.',
      recommended: false,
    });
  });
});

describe('parseQuestions edge cases', () => {
  it('keeps a parenthesis that is not "recommended" as the note', () => {
    const { result } = parseFixture('inception/domain-design/domain-design-questions.md');
    expect(result).toEqual([
      {
        question: 'Which entities are kept',
        letters: ['A', 'B', 'C'],
        choice: 'Steps; Laps; Agents',
        recommended: false,
        note: 'all three',
        questionsPath: `${R}/inception/domain-design/domain-design-questions.md`,
      },
    ]);
  });

  it('gives no decision for an empty answer', () => {
    const { result, notices } = parseFixture(
      'inception/units-generation/units-generation-questions.md',
    );
    expect(result.map((decision) => decision.choice)).toEqual(['Two units']);
    expect(notices).toEqual([]);
  });

  it('gives a notice, not an error, for a section with no answer line', () => {
    const { result, notices } = parseQuestions('## Q1. Open\nA. Yes\n', 'x-questions.md');
    expect(result).toEqual([]);
    expect(notices).toEqual([
      { path: 'x-questions.md', reason: 'question "Open" has no [Answer]: line' },
    ]);
  });

  it('reads CRLF the same as LF', () => {
    const text = readFileSync(`${R}/ideation/intent-capture/intent-capture-questions.md`, 'utf8');
    expect(parseQuestions(text.replace(/\r?\n/g, '\r\n'), 'q.md')).toEqual(
      parseQuestions(text.replace(/\r\n/g, '\n'), 'q.md'),
    );
  });

  it('reads "recommended; …" with a semicolon and takes the first answer line only', () => {
    const text = [
      '## Q1. [Product] Pick',
      'A. One',
      'B. Two',
      '',
      '[Answer]: B (recommended; taken as the default)',
      '[Answer]: A',
    ].join('\n');
    expect(parseQuestions(text, 'q.md').result[0]).toMatchObject({
      letters: ['B'],
      choice: 'Two',
      recommended: true,
      note: 'taken as the default',
    });
  });

  it('takes a letter answer with other trailing text as free text, and scrubs local paths', () => {
    const text = '## Q1. Where\n\n[Answer]: A file at C:\\Users\\demo\\brand\\src\\x.ts is fine\n';
    expect(parseQuestions(text, 'q.md').result[0]).toMatchObject({
      letters: [],
      choice: 'A file at src/x.ts is fine',
    });
  });
});
