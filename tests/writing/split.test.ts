import { describe, expect, it } from 'vitest';
import { BOM, scanLines } from '../../src/lib/writing/scan.ts';
import { linesText, splitGuide } from '../../src/lib/writing/split.ts';

const FILE = 'src/content/guides/x.md';
const split = (text: string, firstLine = 1) => splitGuide(FILE, scanLines(text, firstLine));

describe('splitGuide (BR2.1, BR2.7)', () => {
  it('splits the body at its one heading', () => {
    const result = split('General text.\n\n## In this build\n\nBuild text.');
    expect(result.issues).toEqual([]);
    expect(linesText(result.general)).toBe('General text.\n');
    expect(linesText(result.inThisBuild)).toBe('\nBuild text.');
  });

  it('accepts trailing # marks and spaces on the heading', () => {
    const result = split('A\n## In this build ##  \nB');
    expect(result.issues).toEqual([]);
    expect(linesText(result.inThisBuild)).toBe('B');
  });

  it('ignores the heading inside a fence', () => {
    const result = split('A\n```md\n## In this build\n```\n## In this build\nB');
    expect(result.issues).toEqual([]);
    expect(linesText(result.general)).toBe('A\n```md\n## In this build\n```');
  });

  it('is fatal with zero headings, and matches the text case-sensitively', () => {
    const result = split('A\n## In This Build\nB');
    expect(result.issues).toEqual([
      {
        severity: 'fatal',
        file: FILE,
        message: "found no '## In this build' heading; a guide has exactly one",
      },
    ]);
    expect(linesText(result.general)).toBe('A\n## In This Build\nB');
    expect(result.inThisBuild).toEqual([]);
  });

  it('is fatal with two headings, naming the second line', () => {
    expect(split('A\n## In this build\nB\n## In this build\nC', 10).issues).toEqual([
      {
        severity: 'fatal',
        file: FILE,
        line: 13,
        message: "found 2 '## In this build' headings; a guide has exactly one",
      },
    ]);
  });

  it('is fatal on a setext form, naming the text line', () => {
    expect(split('A\n\nIn this build\n-------------\nB').issues).toEqual([
      {
        severity: 'fatal',
        file: FILE,
        line: 3,
        message: "an underlined 'In this build' heading: use '## In this build'",
      },
    ]);
  });

  it('is fatal on a level-3 form, naming its line', () => {
    expect(split('A\n### In this build\nB').issues).toEqual([
      {
        severity: 'fatal',
        file: FILE,
        line: 2,
        message: "a level-3 'In this build' heading: use '## In this build'",
      },
    ]);
  });

  it('reads a BOM and CRLF body the same as LF', () => {
    const result = split(`${BOM}A\r\n## In this build\r\nB\r\n`);
    expect(result.issues).toEqual([]);
    expect(linesText(result.general)).toBe('A');
    expect(linesText(result.inThisBuild)).toBe('B\n');
  });
});
