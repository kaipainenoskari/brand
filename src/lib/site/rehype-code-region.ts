import type { HastPluginDefinition } from 'satteri';

/**
 * Code blocks as keyboard-reachable regions (A20, NFR10.16; frontend-components
 * "CodeBlock"). Each `pre` that holds a `code` element gets `role="region"`,
 * `tabindex="0"` and `aria-label="Code example"`, plus the fence language
 * when there is one. Only those three attributes are set: never `style`, so
 * the CSP (`style-src 'self'`) and `verify:built` both stay satisfied. A
 * `pre` without `code` (raw HTML) is left alone.
 *
 * Registered through Sätteri's own `hastPlugins` option in `astro.config.ts`
 * (plan Step 2): `markdown.rehypePlugins` is not used.
 */

export const CODE_LABEL = 'Code example';

/** The few HAST fields this module reads. */
export interface HastLikeNode {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastLikeNode[];
}

/** The fence language from a `code` element's `language-<name>` class, if any. */
export function codeLanguage(code: HastLikeNode): string | undefined {
  const className = code.properties?.['className'];
  const classes = Array.isArray(className)
    ? className.map(String)
    : typeof className === 'string'
      ? className.split(/\s+/)
      : [];
  const found = classes.find((name) => name.startsWith('language-'));
  const language = found?.slice('language-'.length);
  return language === undefined || language === '' ? undefined : language;
}

/**
 * The properties to set on a `pre`, or undefined when it holds no `code`
 * element. Pure.
 */
export function codeRegionProperties(
  pre: HastLikeNode,
): Record<string, string | number> | undefined {
  if (pre.type !== 'element' || pre.tagName !== 'pre') {
    return undefined;
  }
  const code = (pre.children ?? []).find(
    (child) => child.type === 'element' && child.tagName === 'code',
  );
  if (code === undefined) {
    return undefined;
  }
  const language = codeLanguage(code);
  return {
    role: 'region',
    tabIndex: 0,
    ariaLabel: language === undefined ? CODE_LABEL : `${CODE_LABEL} (${language})`,
  };
}

/** Applies the region properties to every `pre` in a tree, in place. Returns how many it changed. */
export function markCodeRegions(tree: HastLikeNode): number {
  let changed = 0;
  const properties = codeRegionProperties(tree);
  if (properties !== undefined) {
    tree.properties = { ...tree.properties, ...properties };
    changed += 1;
  }
  for (const child of tree.children ?? []) {
    changed += markCodeRegions(child);
  }
  return changed;
}

/** The thin adapter in Sätteri's HAST plugin signature. */
export const codeRegion: HastPluginDefinition = {
  name: 'brand-code-region',
  element: {
    filter: ['pre'],
    visit(node, ctx) {
      const properties = codeRegionProperties(node as unknown as HastLikeNode);
      if (properties === undefined) {
        return;
      }
      for (const [key, value] of Object.entries(properties)) {
        ctx.setProperty(node, key, value);
      }
    },
  },
};
