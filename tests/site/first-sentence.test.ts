import { describe, expect, it } from 'vitest';
import { collapseWhitespace, firstSentence } from '../../src/lib/site/first-sentence.ts';

describe('firstSentence', () => {
  it('ends at the first full stop outside quotes (the spec case)', () => {
    const text =
      'The section says "None", but the Q9 answer only settled who reviews it. It said nothing else.';
    expect(firstSentence(text)).toBe(
      'The section says "None", but the Q9 answer only settled who reviews it.',
    );
  });

  it('does not end inside quotes', () => {
    expect(firstSentence('He wrote "Stop. Now." and left. Then more.')).toBe(
      'He wrote "Stop. Now." and left.',
    );
  });

  it('does not end inside brackets', () => {
    expect(firstSentence('A rule (see R-2. It applies) holds. Next one.')).toBe(
      'A rule (see R-2. It applies) holds.',
    );
  });

  it('returns the whole text when there is no sentence end', () => {
    expect(firstSentence('no full stop here')).toBe('no full stop here');
  });

  it('collapses whitespace runs', () => {
    expect(firstSentence('One  \n\t sentence.   Two.')).toBe('One sentence.');
  });

  it('ends at ? and !', () => {
    expect(firstSentence('Is this right? Yes.')).toBe('Is this right?');
    expect(firstSentence('Fixed it! And more.')).toBe('Fixed it!');
  });

  it('does not end at an abbreviation followed by a lower-case letter', () => {
    expect(firstSentence('Use e.g. a list. Then stop.')).toBe('Use e.g. a list.');
  });

  it('ends before a digit or a quote', () => {
    expect(firstSentence('First. 2 more.')).toBe('First.');
    expect(firstSentence('First. "Quoted" next.')).toBe('First.');
  });

  it('ends at the end of the text', () => {
    expect(firstSentence('Only one sentence.')).toBe('Only one sentence.');
  });
});

describe('collapseWhitespace', () => {
  it('trims and collapses', () => {
    expect(collapseWhitespace('  a \n b  ')).toBe('a b');
  });
});
