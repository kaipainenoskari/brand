import type { LoadedBrandData } from '../brand/load.ts';
import type { LoadedWriting } from '../writing/load.ts';
import { fieldsJson, renderFields, type ProfileFieldValues } from './fields.ts';
import { findProblems, type ProfileProblem } from './problems.ts';
import { renderReadme } from './readme.ts';

/**
 * The one render (u7 W1) that `bun run profile`, `profile:check`, publish
 * and U9's consistency check all use. Pure.
 */
export interface RenderResult {
  readme: string;
  fields: ProfileFieldValues;
  problems: ProfileProblem[];
}

export function render(brand: LoadedBrandData, writing: LoadedWriting): RenderResult {
  return {
    readme: renderReadme(brand, writing),
    fields: renderFields(brand),
    problems: findProblems(brand, writing),
  };
}

/** The two committed render outputs (BR7.1). */
export const OUT_FILES = {
  readme: 'out/github/README.md',
  fields: 'out/github/fields.json',
} as const;

export type OutFile = 'README.md' | 'fields.json';

/**
 * BR7.3: the committed files that are missing or differ from the render, in
 * the order README.md, fields.json. CR LF is read as LF, so a Windows
 * checkout is not stale on line ends alone.
 */
export function staleFiles(
  result: RenderResult,
  committed: Record<OutFile, string | undefined>,
): OutFile[] {
  const expected: [OutFile, string][] = [
    ['README.md', result.readme],
    ['fields.json', fieldsJson(result.fields)],
  ];
  return expected
    .filter(([file, text]) => committed[file]?.replace(/\r\n/g, '\n') !== text)
    .map(([file]) => file);
}
