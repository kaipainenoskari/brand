// @astrojs/markdown-satteri (0.5.0) ships with astro and is not declared in package.json on purpose (infrastructure design: no new dependency). If an Astro upgrade drops it, this import fails the build at once.
import { satteri } from '@astrojs/markdown-satteri';
import { defineConfig } from 'astro/config';
import { shownNumbers } from './src/integrations/shown-numbers.ts';
import { codeRegion } from './src/lib/site/rehype-code-region.ts';

// Static output only: no server code runs when a reader visits.
// Stylesheets are never inlined, so the Content-Security-Policy in vercel.json
// (style-src 'self') does not block them on the live site.
export default defineConfig({
  output: 'static',
  build: {
    inlineStylesheets: 'never',
  },
  // Writes .astro/shown-numbers.json once, at astro:build:done (BR2.4, TS-17).
  integrations: [shownNumbers()],
  markdown: {
    // Highlighting writes inline style= attributes, which the CSP refuses.
    syntaxHighlight: false,
    // Each code block becomes a labelled keyboard region (A20).
    processor: satteri({ hastPlugins: [codeRegion] }),
  },
  vite: {
    // Every asset is a file of its own: no data: URLs (img-src/font-src 'self').
    build: { assetsInlineLimit: 0 },
  },
});
