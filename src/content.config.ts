import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { GUIDES_DIR, NOTES_DIR, WRITING_GLOB, slugOf } from './lib/writing/paths.ts';
import { guideFrontMatter, noteFrontMatter } from './lib/writing/schema.ts';

/**
 * Guides and notes as Astro content collections (u4 TS-11). Astro renders
 * the Markdown with its built-in processor; there is no MDX. The folders, the
 * glob (which skips README.md) and the slug come from the same module the
 * writing loader uses, so both read the same files under the same ids. The
 * schemas are the loader's own strict schemas (security-design "Two gates,
 * one schema").
 */

const guides = defineCollection({
  loader: glob({
    pattern: [...WRITING_GLOB],
    base: `./${GUIDES_DIR}`,
    generateId: ({ entry }) => slugOf(entry),
  }),
  schema: guideFrontMatter,
});

const notes = defineCollection({
  loader: glob({
    pattern: [...WRITING_GLOB],
    base: `./${NOTES_DIR}`,
    generateId: ({ entry }) => slugOf(entry),
  }),
  schema: noteFrontMatter,
});

export const collections = { guides, notes };
