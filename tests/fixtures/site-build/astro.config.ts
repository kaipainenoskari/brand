import { satteri } from '@astrojs/markdown-satteri';
import { defineConfig } from 'astro/config';
import { shownNumbers } from '../../../src/integrations/shown-numbers.ts';
import { codeRegion } from '../../../src/lib/site/rehype-code-region.ts';

// A two-page build that proves the shown-number collector is one per build
// process (TS-17): pages and a component record numbers; the integration
// writes them all once at astro:build:done.
export default defineConfig({
  output: 'static',
  outDir: '../../.tmp/site-build/dist',
  build: {
    inlineStylesheets: 'never',
  },
  integrations: [shownNumbers()],
  markdown: {
    syntaxHighlight: false,
    processor: satteri({ hastPlugins: [codeRegion] }),
  },
});
