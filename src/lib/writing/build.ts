import { getCollection } from 'astro:content';
import { compareSlugs, formatIssue, loadWriting, type LoadedWriting } from './load.ts';

/**
 * The build's entry point to the writing (u4 security-design "Load once per
 * build"; cicd-pipeline review fix 4). It loads from `process.cwd()`, the repo
 * root, never from this module's own path, so bundling cannot move it. The
 * result is memoised for the build process, so each warning prints once
 * however many pages call it. It then checks that the loader and the Astro
 * collections see the same slugs, and stops the build naming any difference.
 *
 * Only this file imports `astro:content`; the tests use `loadWriting`.
 */

let cached: Promise<LoadedWriting> | undefined;

async function loadForBuild(): Promise<LoadedWriting> {
  const loaded = await loadWriting(process.cwd());
  for (const issue of loaded.issues) {
    console.warn(formatIssue(issue));
  }
  const [guides, notes] = await Promise.all([getCollection('guides'), getCollection('notes')]);
  const problems = compareSlugs(loaded, {
    guides: guides.map((entry) => entry.id),
    notes: notes.map((entry) => entry.id),
  });
  if (problems.length > 0) {
    throw new Error(
      `writing: the loader and the collections disagree:\n  ${problems.join('\n  ')}`,
    );
  }
  return loaded;
}

export function getWriting(): Promise<LoadedWriting> {
  cached ??= loadForBuild();
  return cached;
}
