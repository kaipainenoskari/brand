import { describe, expect, it } from 'vitest';
import { BOM, maskInlineCode, normaliseText, scanLines } from '../../src/lib/writing/scan.ts';

const kinds = (text: string) => scanLines(text).map((line) => line.kind);

describe('scanLines: fences (BR2.7)', () => {
  it('marks ``` and ~~~ fences, with up to three leading spaces, as code', () => {
    expect(kinds('a\n```ts\nx\n```\nb')).toEqual(['prose', 'code', 'code', 'code', 'prose']);
    expect(kinds('   ~~~\n## In this build\n   ~~~\nb')).toEqual(['code', 'code', 'code', 'prose']);
  });

  it('does not open a fence with four leading spaces or two backticks', () => {
    expect(kinds('    ```\nx')).toEqual(['prose', 'prose']);
    expect(kinds('``\nx')).toEqual(['prose', 'prose']);
  });

  it('closes only on the same marker, at least as long', () => {
    expect(kinds('````\n```\n~~~\n````\nafter')).toEqual(['code', 'code', 'code', 'code', 'prose']);
  });

  it('keeps an unclosed fence open to the end', () => {
    expect(kinds('```\n# not a heading')).toEqual(['code', 'code']);
  });

  it('does not treat a backtick line with a backtick in its info string as a fence', () => {
    expect(kinds('``` a`b\nx')).toEqual(['prose', 'prose']);
  });
});

describe('scanLines: headings (BR2.7, BR1.10)', () => {
  it('reads an ATX heading with trailing # marks and spaces', () => {
    const [line] = scanLines('## In this build ##   ');
    expect(line).toMatchObject({ kind: 'heading', level: 2, heading: 'In this build' });
    expect(scanLines('#   Title')[0]).toMatchObject({ level: 1, heading: 'Title' });
    expect(scanLines('### In this build')[0]).toMatchObject({ level: 3 });
  });

  it('needs a space after the # marks', () => {
    expect(kinds('##In this build')).toEqual(['prose']);
    expect(kinds('####### seven')).toEqual(['prose']);
  });

  it('reads a setext underline only under a prose line', () => {
    const lines = scanLines('In this build\n---\n\n---\nTitle\n===');
    expect(lines[1]).toMatchObject({
      kind: 'setext-underline',
      level: 2,
      heading: 'In this build',
    });
    expect(lines[3]?.kind).toBe('prose');
    expect(lines[5]).toMatchObject({ kind: 'setext-underline', level: 1, heading: 'Title' });
  });

  it('numbers lines from firstLine', () => {
    expect(scanLines('a\nb', 9).map((line) => line.number)).toEqual([9, 10]);
  });
});

describe('scanLines: inline code and comments', () => {
  it('blanks inline code spans but keeps their width', () => {
    const [line] = scanLines('say `Bolt` and ``a ` b`` here');
    expect(line?.noCode).toBe(`say ${' '.repeat(6)} and ${' '.repeat(9)} here`);
    expect(line?.noCode).toHaveLength(line?.raw.length ?? -1);
  });

  it('leaves an unmatched backtick run as text', () => {
    expect(maskInlineCode('a ` b `` c')).toBe('a ` b `` c');
  });

  it('blanks HTML comments, also across lines, in visible but not noCode', () => {
    const lines = scanLines('a <!-- Bolt --> b\nc <!-- open\n## hidden\nclose --> d');
    expect(lines[0]?.visible).toBe('a               b');
    expect(lines[0]?.noCode).toBe('a <!-- Bolt --> b');
    expect(lines[1]?.visible.trim()).toBe('c');
    expect(lines[2]?.kind).toBe('prose');
    expect(lines[3]?.visible.trim()).toBe('d');
  });

  it('does not open a comment from inside inline code', () => {
    const lines = scanLines('`<!--` x\nBolt');
    expect(lines[1]?.visible).toBe('Bolt');
  });
});

describe('scanLines: BOM and line ends', () => {
  it('drops a leading BOM and reads CRLF and CR like LF', () => {
    expect(BOM.charCodeAt(0)).toBe(0xfeff);
    expect(normaliseText(`${BOM}a\r\nb\rc`)).toBe('a\nb\nc');
    expect(normaliseText(`a${BOM}`)).toBe(`a${BOM}`);
    const crlf = scanLines(`${BOM}## In this build\r\n\`\`\`\r\nx\r\n\`\`\`\r\n`);
    expect(crlf.map((line) => line.raw)).toEqual(['## In this build', '```', 'x', '```', '']);
    expect(crlf[0]).toMatchObject({ kind: 'heading', heading: 'In this build' });
  });
});
