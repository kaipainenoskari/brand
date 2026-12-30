import { readFile } from 'node:fs/promises';
import { parseDocument } from 'yaml';
import { z } from 'zod';
import type { ReceiptsExport } from '../receipts/schema.ts';
import { SiteError } from './types.ts';

/**
 * The words of Home's scroll story (home loop story design, "Text" and
 * "Honesty rules"): `src/data/home-story.yaml`, checked against the record on
 * every build, so the story can never say something the record does not.
 */

export const HOME_STORY_PATH = 'src/data/home-story.yaml';

const line = z
  .string()
  .trim()
  .min(1, 'must not be empty')
  .refine((text) => !/[\r\n]/.test(text), { message: 'must be one line' })
  .refine((text) => !/\d/.test(text), {
    message: 'must hold no digit: counts come from the record',
  });
const chapter = z.strictObject({ heading: line, text: line });

export const homeStorySchema = z.strictObject({
  step: z.string().min(1),
  opening: z.strictObject({ me: line, text: line }),
  write: chapter,
  found: chapter.extend({ why: line, proof: line }),
  again: chapter,
  passed: chapter,
  onward: chapter,
  whole: z.strictObject({ text: line, open: line }),
  tags: z.strictObject({
    write: line,
    check: line,
    problem: line,
    fix: line,
    again: line,
    passed: line,
  }),
});

export type HomeStory = z.infer<typeof homeStorySchema>;

/** Parses the file's text; one `SiteError` names every field that is wrong. */
export function parseHomeStory(text: string, file: string = HOME_STORY_PATH): HomeStory {
  const doc = parseDocument(text);
  if (doc.errors.length > 0) {
    throw new SiteError(
      doc.errors.map((problem) => ({ file, message: `not valid YAML: ${problem.message}` })),
    );
  }
  const result = homeStorySchema.safeParse(doc.toJS());
  if (!result.success) {
    throw new SiteError(
      result.error.issues.map((issue) => ({
        file,
        field: issue.path.length > 0 ? issue.path.map(String).join('.') : '(root)',
        message: issue.message,
      })),
    );
  }
  return result.data;
}

export async function loadHomeStory(path: string = HOME_STORY_PATH): Promise<HomeStory> {
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch (cause) {
    throw new SiteError([{ file: path, message: `cannot read the file: ${String(cause)}` }]);
  }
  return parseHomeStory(text, path);
}

export interface StoryFacts {
  /** The findings of the first and second check. */
  first: number;
  second: number;
}

/** The record's side of the story; throws when the record no longer tells it. */
export function storyFacts(
  story: HomeStory,
  exported: Pick<ReceiptsExport, 'laps' | 'findings'>,
  file: string = HOME_STORY_PATH,
): StoryFacts {
  const fail = (field: string, message: string): never => {
    throw new SiteError([{ file, field, stepKey: story.step, message }]);
  };
  const laps = exported.laps
    .filter((lap) => lap.stepKey === story.step)
    .sort((a, b) => a.lap - b.lap);
  const [first, second, third] = laps;
  if (
    laps.length !== 3 ||
    first?.verdict !== 'NOT-READY' ||
    second?.verdict !== 'NOT-READY' ||
    third?.verdict !== 'READY'
  ) {
    return fail('step', 'the story needs three checks: problems, problems, passed');
  }
  const quoted = exported.findings.some(
    (finding) =>
      finding.reviewPath === first.reviewHref && finding.text.includes(story.found.proof),
  );
  if (!quoted) fail('found.proof', "is not in the first check's findings");
  return { first: first.findings, second: second.findings };
}

const WORDS = [
  'no',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
] as const;

/** A count as it reads in a sentence: a word below ten, digits from ten. */
export function countWord(count: number): string {
  return WORDS[count] ?? String(count);
}

/** Puts the record's numbers into a line; a number that starts a sentence gets a capital. */
export function fillStory(text: string, facts: StoryFacts): string {
  return text.replace(
    /([.!?] )?\{(first|second)\}/g,
    (_, stop: string | undefined, name: keyof StoryFacts, at: number) => {
      const word = countWord(facts[name]);
      return stop === undefined && at > 0
        ? word
        : `${stop ?? ''}${word.charAt(0).toUpperCase()}${word.slice(1)}`;
    },
  );
}
