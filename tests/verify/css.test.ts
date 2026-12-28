import { describe, expect, it } from 'vitest';
import {
  cssBlocks,
  cssFileProblems,
  cssProblems,
  cssRules,
  touchTargetProblems,
} from '../../scripts/verify/css.ts';

const check = (css: string) => cssFileProblems('a.css', css).map((problem) => problem.check);

describe('css-motion and css-look', () => {
  it.each([
    ['@keyframes spin{from{opacity:0}}', 'css-motion'],
    ['a{animation:spin 1s}', 'css-motion'],
    ['a{animation-name:spin}', 'css-motion'],
    ['a{transition:color .2s}', 'css-motion'],
    ['html{scroll-behavior:smooth}', 'css-motion'],
    ['a{background:linear-gradient(red,blue)}', 'css-look'],
    ['a{background:repeating-radial-gradient(red,blue)}', 'css-look'],
    ['a{background:conic-gradient(red,blue)}', 'css-look'],
    ['a{backdrop-filter:blur(2px)}', 'css-look'],
  ])('%s fails %s', (css, expected) => {
    expect(check(css)).toEqual([expected]);
  });

  it('passes a banned word inside a comment, and scroll-behavior auto', () => {
    expect(
      check(
        '/* no transition: here, no linear-gradient( */ a{color:red} html{scroll-behavior:auto}',
      ),
    ).toEqual([]);
  });

  it('does not take a property that only ends in the word for it', () => {
    expect(check('a{view-transition-name:none}')).toEqual([]);
  });
});

describe('css-offsite', () => {
  it('fails an absolute or protocol-relative url() and @import, and a data: url', () => {
    expect(
      check(
        '@import url("https://fonts.example.com/a.css"); a{background:url(//cdn.example.com/x.png)} b{background:url(data:image/png;base64,AA)}',
      ),
    ).toEqual(['css-offsite', 'css-offsite', 'data-url']);
  });

  it('passes site-relative urls', () => {
    expect(check("@font-face{src:url('/_astro/f.woff2')} @import './tokens.css';")).toEqual([]);
  });
});

describe('touch-target', () => {
  const SIZE = '{min-height:44px;min-width:44px;display:inline-flex}';
  const BOTH = `.site-header a,.site-footer a${SIZE}`;
  const missing = (group: string) =>
    `no stylesheet gives the ${group} links a box of min-height: 44px and min-width: 44px`;
  const messages = (...files: string[]) =>
    touchTargetProblems(new Map(files.map((css, at) => [`${at}.css`, css]))).map(
      (problem) => problem.message,
    );

  it.each([
    ['minified', [BOTH]],
    [
      'spaced',
      [
        '.site-nav a,\n.site-header  a,\n.site-footer a {\n  min-width: 44px;\n  min-height: 44px;\n  display: inline-flex;\n}',
      ],
    ],
    ['one rule per group, in two files', [`.site-header a${SIZE}`, `.site-footer a${SIZE}`]],
  ])('passes both groups: %s', (_form, files) => {
    expect(messages(...files)).toEqual([]);
  });

  it.each([
    ['the footer rule missing', `.site-header a${SIZE}`, ['footer']],
    ['the header rule missing', `.site-footer a${SIZE}`, ['header']],
    ['no rule at all', 'a{color:red}', ['header', 'footer']],
    [
      'the width missing',
      '.site-header a,.site-footer a{min-height:44px;display:flex}',
      ['header', 'footer'],
    ],
    [
      'the height missing',
      `.site-header a${SIZE}.site-footer a{min-width:44px;display:flex}`,
      ['footer'],
    ],
    [
      'a smaller width',
      `.site-header a${SIZE}.site-footer a{min-height:44px;min-width:40px;display:flex}`,
      ['footer'],
    ],
    [
      'a smaller height',
      `.site-header a{min-height:24px;min-width:44px;display:flex}.site-footer a${SIZE}`,
      ['header'],
    ],
    ['the rule only in a comment', `/* ${BOTH} */`, ['header', 'footer']],
    ['a rule on another tag', `.site-header abbr,.site-footer a${SIZE}`, ['header']],
    ['a rule that misses the name link', `.site-nav a,.site-footer a${SIZE}`, ['header']],
    [
      'no display, so the links stay inline',
      `.site-header a${SIZE}.site-footer a{min-height:44px;min-width:44px}`,
      ['footer'],
    ],
    [
      'an inline display',
      `.site-header a${SIZE}.site-footer a{min-height:44px;min-width:44px;display:inline}`,
      ['footer'],
    ],
    [
      'a later smaller value in the same rule',
      `.site-header a${SIZE}.site-footer a{min-height:44px;min-width:44px;display:flex;min-height:24px}`,
      ['footer'],
    ],
    [
      'a rule for wide screens only',
      `.site-header a${SIZE}@media (min-width:640px){.site-footer a${SIZE}}`,
      ['footer'],
    ],
    ['a rule for hover only', `.site-header a,.site-footer a:hover${SIZE}`, ['footer']],
  ])('fails each missing group once: %s', (_case, css, groups) => {
    expect(messages(css)).toEqual(groups.map(missing));
  });

  it('reads rules inside media queries', () => {
    expect(cssRules('@media (min-width:40em){.site-header a{min-height:44px}}')).toEqual([
      ['.site-header a', 'min-height:44px'],
    ]);
    expect(cssProblems(new Map([['a.css', `@media print{a{color:red}}${BOTH}`]]))).toEqual([]);
  });
});

// u6 TS-U6-4, NFR3.5, BR5.4 (review fix R-01): the block-aware reader.
describe('cssBlocks', () => {
  it('reads keyframes nested in a media block at depth 1', () => {
    const { blocks, error } = cssBlocks(
      '@media  (prefers-reduced-motion:\n no-preference){@keyframes a{from{opacity:0}}.x{color:red}}',
    );
    expect(error).toBeUndefined();
    expect(blocks.map((block) => [block.kind, block.prelude, block.depth])).toEqual([
      ['media', '@media (prefers-reduced-motion: no-preference)', 0],
      ['keyframes', '@keyframes a', 1],
    ]);
    expect(blocks[1]?.body).toBe('from{opacity:0}');
  });

  it('ignores a brace inside a comment', () => {
    expect(cssBlocks('/* { */@media print{a{color:red}}')).toEqual({
      blocks: [
        {
          kind: 'media',
          prelude: '@media print',
          body: 'a{color:red}',
          depth: 0,
          start: 0,
          end: 26,
        },
      ],
    });
  });

  it('ignores a brace inside a quoted string', () => {
    const { blocks, error } = cssBlocks('@media print{a::after{content:"}"}}b{color:red}');
    expect(error).toBeUndefined();
    expect(blocks).toHaveLength(1);
    expect(blocks[0]?.body).toBe('a::after{content:"}"}');
  });

  it('reports an unclosed brace at its offset', () => {
    expect(cssBlocks('a{color:red}@media print{b{color:red}').error).toEqual({ offset: 24 });
  });

  it('reports a stray closing brace at its offset', () => {
    expect(cssBlocks('a{color:red}}').error).toEqual({ offset: 12 });
  });
});

describe('css-motion has no exception', () => {
  it.each(['styles/loops-replay.css', '_astro/site.css'])(
    'fails motion in %s, even for readers who allow it',
    (path) => {
      const css =
        '@media (prefers-reduced-motion: no-preference){@keyframes a{from{opacity:0}}.b{animation:a 1s}}';
      expect(cssFileProblems(path, css).map((problem) => problem.message)).toEqual([
        `dist/${path}: uses @keyframes`,
        `dist/${path}: uses animation`,
      ]);
    },
  );
});
