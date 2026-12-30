import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { countDoneStages } from '../../scripts/receipts/count.ts';

// The fixture copies the real record's layout: a comment line, blank lines,
// five phase headings, EXECUTE and SKIP lines and every box. Six stages are
// `[x]` inside the section (one of them a SKIP stage); the `[x]` lines before
// and after the section must not count.
const EXPECTED_DONE = 6;

const fixtureText = readFileSync('tests/fixtures/records/stage-progress.md', 'utf8');
const lf = fixtureText.replace(/\r\n/g, '\n');
const crlf = lf.replace(/\n/g, '\r\n');

function section(...lines: string[]): string {
  return ['# Record', '', '## Stage Progress', ...lines, '', '## Current Status', ''].join('\n');
}

describe('countDoneStages', () => {
  it('counts the done stages in the LF fixture', () => {
    expect(countDoneStages(lf)).toEqual({ count: EXPECTED_DONE, errors: [] });
  });

  it('counts the same in the CRLF fixture', () => {
    expect(crlf).toContain('\r\n');
    expect(countDoneStages(crlf)).toEqual({ count: EXPECTED_DONE, errors: [] });
  });

  it('reports a malformed line with its line number', () => {
    const result = countDoneStages(section('- [x] good-stage — EXECUTE', '* not a stage line'));
    expect(result.errors).toEqual(['Line 5: malformed stage line: "* not a stage line"']);
  });

  it('treats an ASCII hyphen instead of the em dash as malformed', () => {
    const result = countDoneStages(section('- [x] some-stage - EXECUTE'));
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toMatch(/^Line 4: malformed/);
  });

  it('reports a missing section', () => {
    expect(countDoneStages('# Record\n\n## Current Status\n')).toEqual({
      count: 0,
      errors: ['Section "## Stage Progress" not found'],
    });
  });

  it('reports a repeated slug instead of counting it twice', () => {
    const result = countDoneStages(
      section('- [x] same-stage — EXECUTE', '- [x] same-stage — EXECUTE'),
    );
    expect(result.count).toBe(1);
    expect(result.errors).toEqual(['Line 5: stage "same-stage" is listed more than once']);
  });

  it('returns zero when no stage is done', () => {
    expect(
      countDoneStages(section('### PHASE', '- [ ] a-stage — EXECUTE', '- [-] b-stage — SKIP')),
    ).toEqual({ count: 0, errors: [] });
  });

  it('ends the section at the next "## " heading but not at "### "', () => {
    const text = [
      '## Stage Progress',
      '### PHASE ONE',
      '- [x] one — EXECUTE',
      '### PHASE TWO',
      '- [x] two — EXECUTE',
      '## Next Section',
      '- [x] three — EXECUTE',
      'free text that would be malformed inside the section',
    ].join('\n');
    expect(countDoneStages(text)).toEqual({ count: 2, errors: [] });
  });
});
