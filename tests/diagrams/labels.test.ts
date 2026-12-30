import { describe, expect, it } from 'vitest';
import { fitLabel } from '../../src/lib/diagrams/labels.ts';

// u6 BR1.6, NFR4.3: labels over 22 characters are cut at a word with an ellipsis.

const length = (text: string) => Array.from(text).length;

describe('fitLabel', () => {
  it('leaves a short label unchanged', () => {
    expect(fitLabel('Code Generation')).toEqual({ text: 'Code Generation', cut: false });
  });

  it('leaves exactly 22 characters unchanged', () => {
    const text = 'Requirements Analysis!';
    expect(length(text)).toBe(22);
    expect(fitLabel(text)).toEqual({ text, cut: false });
  });

  it('cuts 23 characters at a word, with the ellipsis, to at most 22', () => {
    const text = 'Requirements Analysis 2'.replace('2', 'x');
    expect(length(text)).toBe(23);
    const fitted = fitLabel(text);
    expect(fitted).toEqual({ text: 'Requirements Analysis…', cut: true });
    expect(length(fitted.text)).toBeLessThanOrEqual(22);
  });

  it('cuts a 30-character word hard', () => {
    const word = 'a'.repeat(30);
    const fitted = fitLabel(word);
    expect(fitted.cut).toBe(true);
    expect(fitted.text).toBe(`${'a'.repeat(21)}…`);
    expect(length(fitted.text)).toBe(22);
  });

  it('counts an astral character as one', () => {
    const text = `${'b'.repeat(21)}😀`;
    expect(length(text)).toBe(22);
    expect(fitLabel(text)).toEqual({ text, cut: false });
    expect(fitLabel(`${text}c`).cut).toBe(true);
  });

  it('returns the empty string unchanged', () => {
    expect(fitLabel('')).toEqual({ text: '', cut: false });
  });

  it('takes a smaller budget', () => {
    expect(fitLabel('phase bands here', 8)).toEqual({ text: 'phase…', cut: true });
  });
});
