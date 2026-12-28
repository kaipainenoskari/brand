import { markdownToHtml } from 'satteri';
import { describe, expect, it } from 'vitest';
import {
  codeLanguage,
  codeRegion,
  codeRegionProperties,
  markCodeRegions,
  type HastLikeNode,
} from '../../src/lib/site/rehype-code-region.ts';

function pre(children: HastLikeNode[]): HastLikeNode {
  return { type: 'element', tagName: 'pre', properties: {}, children };
}

function code(className?: string[]): HastLikeNode {
  return {
    type: 'element',
    tagName: 'code',
    properties: className === undefined ? {} : { className },
    children: [{ type: 'text' }],
  };
}

describe('codeRegionProperties', () => {
  it('labels a block with its language', () => {
    expect(codeRegionProperties(pre([code(['language-ts'])]))).toEqual({
      role: 'region',
      tabIndex: 0,
      ariaLabel: 'Code example (ts)',
    });
  });

  it('labels a block without a language', () => {
    expect(codeRegionProperties(pre([code()]))?.['ariaLabel']).toBe('Code example');
  });

  it('leaves a pre without code alone', () => {
    expect(codeRegionProperties(pre([{ type: 'text' }]))).toBeUndefined();
  });

  it('leaves anything that is not a pre alone', () => {
    expect(codeRegionProperties(code(['language-ts']))).toBeUndefined();
  });

  it('reads a class string as well as a class list', () => {
    expect(
      codeLanguage({
        type: 'element',
        tagName: 'code',
        properties: { className: 'x language-sh' },
      }),
    ).toBe('sh');
    expect(codeLanguage(code(['language-']))).toBeUndefined();
  });
});

describe('markCodeRegions', () => {
  it('marks every pre in a tree and never adds style', () => {
    const tree: HastLikeNode = {
      type: 'root',
      children: [pre([code(['language-ts'])]), { type: 'element', tagName: 'p', children: [] }],
    };
    expect(markCodeRegions(tree)).toBe(1);
    expect(tree.children?.[0]?.properties).toEqual({
      role: 'region',
      tabIndex: 0,
      ariaLabel: 'Code example (ts)',
    });
    expect(JSON.stringify(tree)).not.toContain('style');
  });

  it('changes nothing in a tree with no pre', () => {
    const tree: HastLikeNode = { type: 'root', children: [{ type: 'text' }] };
    expect(markCodeRegions(tree)).toBe(0);
    expect(tree).toEqual({ type: 'root', children: [{ type: 'text' }] });
  });
});

describe('the Sätteri plugin', () => {
  it('renders a fenced block as a labelled region with plain code text', async () => {
    const source = 'Text.\n\n```ts\nconst answer = 1 < 2;\n```\n';
    const { html } = await markdownToHtml(source, { hastPlugins: [codeRegion] });
    expect(html).toContain('<pre role="region" tabindex="0" aria-label="Code example (ts)">');
    expect(html).toContain('const answer = 1 &lt; 2;');
    expect(html).not.toContain('style=');
    expect(html).not.toContain('<span');
  });

  it('leaves a raw HTML pre unlabelled', async () => {
    const { html } = await markdownToHtml('<pre>raw</pre>\n', { hastPlugins: [codeRegion] });
    expect(html).toContain('<pre>raw</pre>');
  });
});
