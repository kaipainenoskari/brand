import { readFile } from 'node:fs/promises';
import { parseDocument } from 'yaml';
import { z } from 'zod';
import { SiteError } from './types.ts';

/**
 * How Oskari thinks about agents (work scene design): the words of
 * `src/data/research.yaml`, which Oskari edits. A link inside a sentence is
 * written `[words](https://address)`.
 */

export const RESEARCH_PATH = 'src/data/research.yaml';

const line = z
  .string()
  .trim()
  .min(1, 'must not be empty')
  .refine((text) => !/[\r\n]/.test(text), { message: 'must be one line' });
const address = z.string().regex(/^https:\/\/\S+$/, 'must be an https address');
const LINK = /\[([^\]]+)\]\(([^)]*)\)/g;
/** A sentence that may hold links; every one must lead to an https address. */
const rich = line.refine(
  (text) => [...text.matchAll(LINK)].every((match) => address.safeParse(match[2]).success),
  { message: 'every link must be an https address' },
);

export const researchSchema = z.strictObject({
  heading: line,
  intro: line,
  topics: z.array(z.strictObject({ title: line, text: z.array(rich).min(1) })).min(1),
  questions: z.strictObject({
    heading: line,
    lead: line,
    items: z.array(z.strictObject({ question: line, note: line.optional() })).min(1),
  }),
  learning: z.strictObject({
    heading: line,
    items: z.array(z.strictObject({ name: line, href: address, about: line })).min(1),
  }),
});

export type Research = z.infer<typeof researchSchema>;

export function parseResearch(text: string, file: string = RESEARCH_PATH): Research {
  const doc = parseDocument(text);
  if (doc.errors.length > 0) {
    throw new SiteError(
      doc.errors.map((problem) => ({ file, message: `not valid YAML: ${problem.message}` })),
    );
  }
  const result = researchSchema.safeParse(doc.toJS());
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

export async function loadResearch(path: string = RESEARCH_PATH): Promise<Research> {
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch (cause) {
    throw new SiteError([{ file: path, message: `cannot read the file: ${String(cause)}` }]);
  }
  return parseResearch(text, path);
}

export interface TextPart {
  text: string;
  href?: string;
}

/** A sentence cut into plain text and links, in order. */
export function textParts(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let done = 0;
  for (const match of text.matchAll(LINK)) {
    const [whole, words = '', href = ''] = match;
    if (match.index > done) parts.push({ text: text.slice(done, match.index) });
    parts.push({ text: words, href });
    done = match.index + whole.length;
  }
  if (done < text.length) parts.push({ text: text.slice(done) });
  return parts;
}
