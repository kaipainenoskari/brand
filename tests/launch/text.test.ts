import { describe, expect, it } from 'vitest';
import {
  clean,
  errorText,
  normalise,
  quote,
  safeLine,
  sameTarget,
  sameUrl,
  siteTarget,
} from '../../src/lib/launch/text.ts';

// Comparing and cleaning (BR2.1, BR4.1, BR10.4, NFR6.20, NFR6.21).

const ESC = String.fromCharCode(0x1b);
const BEL = String.fromCharCode(0x07);
const AT = String.fromCharCode(0x40);
/** An invented address, built here so no file holds a plain one. */
const ADDRESS = ['someone', 'example.test'].join(AT);
const MASKED = 'someone(at)example.test';

describe('normalise (BR2.1)', () => {
  it('collapses white space and trims, and changes nothing else', () => {
    expect(normalise('A&B  x\n')).toBe('A&B x');
    expect(normalise('A&B x')).toBe('A&B x');
    expect(normalise('A&amp;B')).toBe('A&amp;B');
    expect(normalise('Software engineer')).not.toBe(normalise('Software Engineer'));
    expect(normalise('2019 – 2020')).not.toBe(normalise('2019 - 2020'));
  });
});

describe('sameTarget (BR4.1)', () => {
  it('ignores a slash before the anchor, and nothing else', () => {
    expect(sameTarget(siteTarget('/work#loop'), '/work/#loop')).toBe(true);
    expect(sameTarget(siteTarget('/work/#loop'), '/work#loop')).toBe(true);
    expect(sameTarget(siteTarget('/work'), '/work/')).toBe(true);
    expect(sameTarget(siteTarget('/work/#loops'), '/work/#loop')).toBe(false);
    expect(sameTarget(siteTarget('/guides/#loop'), '/work/#loop')).toBe(false);
    expect(sameTarget(siteTarget('/work/'), '/work/#loop')).toBe(false);
    expect(sameTarget(null, '/')).toBe(false);
  });
});

describe('sameUrl', () => {
  it('compares through URL, with brackets encoded on both sides', () => {
    expect(sameUrl('https://example.test', 'https://example.test/')).toBe(true);
    expect(sameUrl('https://example.test/a_%28b%29', 'https://example.test/a_(b)')).toBe(true);
    expect(sameUrl('https://example.test/a', 'https://example.test/b')).toBe(false);
  });

  it('compares text that is not a URL as text', () => {
    expect(sameUrl('TODO: site', 'TODO: site')).toBe(true);
    expect(sameUrl('TODO: site', 'https://example.test/')).toBe(false);
  });
});

describe('clean (NFR6.20, NFR6.21)', () => {
  it('leaves normal text alone', () => {
    const text = "  [ ] Read 'x' – 5 of 8 items; café \u{1f600}";
    expect(clean(text)).toBe(text);
  });

  it.each([
    ['a colour', `${ESC}[31mred${ESC}[0m`, 'red'],
    ['a cursor move', `a${ESC}[2;5Hb`, 'ab'],
    ['a window title', `${ESC}]0;title${BEL}text`, 'text'],
    ['a link closed by a string end', `${ESC}]8;;x${ESC}\\text`, 'text'],
    ['a two-character sequence', `${ESC}(Btext${ESC}c`, 'text'],
    ['a one-byte control sequence', `${String.fromCharCode(0x9b)}1mtext`, 'text'],
    ['an escape at the end', `text${ESC}`, 'text'],
    ['a title that never closes', `${ESC}]0;title`, '0;title'],
  ])('removes %s', (_name, text, expected) => {
    expect(clean(text)).toBe(expected);
  });

  it('turns every line break and tab into one space', () => {
    expect(clean('a\r\nb\nc\rd\u2028e\u2029f\tg')).toBe('a b c d e f g');
  });

  it('removes other control characters and direction overrides', () => {
    expect(clean('a\u0000b\u007fc\u0085d\u202ee\u2066f')).toBe('abcdef');
  });

  it('masks an address, in any letter case and with a hidden character inside', () => {
    expect(clean(`mail ${ADDRESS} now`)).toBe(`mail ${MASKED} now`);
    expect(clean(ADDRESS.toUpperCase())).toBe('SOMEONE(at)EXAMPLE.TEST');
    for (const hidden of ['\u0000', '\u200b', '\ufeff', '\u202e', `${ESC}[0m`]) {
      expect(clean(`someone${hidden}${AT}${hidden}example.test`)).toBe(MASKED);
    }
  });

  it('changes nothing the second time', () => {
    const texts = [ADDRESS, `${AT}${AT}b`, `a${AT}${AT} b`, `${ESC}${ESC}[31m[31mx`, 'a\r\n\tb'];
    for (const text of texts) {
      expect(clean(clean(text))).toBe(clean(text));
    }
  });
});

describe('quote (BR10.4)', () => {
  it('cuts after 80 characters and says so', () => {
    expect(quote('x'.repeat(80))).toBe('x'.repeat(80));
    expect(quote('x'.repeat(81))).toBe(`${'x'.repeat(80)}\u2026`);
  });

  it('masks before it cuts, so an address across character 80 leaves no sign', () => {
    for (let before = 60; before <= 80; before += 1) {
      const quoted = quote(`${'x'.repeat(before)} ${ADDRESS}`);
      expect(quoted).not.toContain(AT);
    }
    expect(quote(`${'x'.repeat(69)} ${ADDRESS}`)).toBe(`${'x'.repeat(69)} someone(at\u2026`);
  });

  it('never splits an emoji', () => {
    expect(quote(`${'x'.repeat(79)}\u{1f600}\u{1f600}`)).toBe(`${'x'.repeat(79)}\u{1f600}\u2026`);
  });
});

describe('safeLine (NFR6.21)', () => {
  const root = 'C:\\Users\\someone\\my-repo';

  it.each([
    ['back slashes', 'C:\\Users\\someone\\my-repo\\out\\a.md'],
    ['forward slashes', 'C:/Users/someone/my-repo/out/a.md'],
    ['doubled back slashes', 'C:\\\\Users\\\\someone\\\\my-repo\\\\out\\\\a.md'],
    ['another letter case', 'c:\\users\\SOMEONE\\my-repo\\out\\a.md'],
    ['a file address', 'file:///C:/Users/someone/my-repo/out/a.md'],
  ])('removes the folder written with %s', (_name, path) => {
    expect(safeLine(`cannot read '${path}' here`, root)).toBe("cannot read 'out/a.md' here");
  });

  it('works for a Linux folder and for the folder itself', () => {
    expect(safeLine('open /home/x/repo/out/a.md', '/home/x/repo')).toBe('open out/a.md');
    expect(safeLine('in /home/x/repo.', '/home/x/repo')).toBe('in ..');
    expect(safeLine(`open ${root}`, root)).toBe('open .');
  });

  it('leaves a longer folder name, and every text for a root that is no full path', () => {
    expect(safeLine('/home/x/repo-two/a', '/home/x/repo')).toBe('/home/x/repo-two/a');
    expect(safeLine('a . b / c', '.')).toBe('a . b / c');
    expect(safeLine('a / b', '/')).toBe('a / b');
  });

  it('cleans the line and cuts nothing', () => {
    expect(safeLine(`${'x'.repeat(200)}\n${ADDRESS}`, root)).toBe(`${'x'.repeat(200)} ${MASKED}`);
  });
});

describe('errorText', () => {
  it('uses the message only', () => {
    const error = new Error('no such file', { cause: new Error('hidden') });
    expect(errorText(error)).toBe('no such file');
  });

  it('turns a thrown value that is no Error into text', () => {
    expect(errorText('plain')).toBe('plain');
    expect(errorText(undefined)).toBe('undefined');
    expect(errorText(7)).toBe('7');
  });
});
