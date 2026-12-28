import { z } from 'zod';

/**
 * Front-matter schemas for guides and notes (u4 `entities.md`; BR1.1, BR1.2,
 * BR1.5; TS-11). Both the Astro collections and the writing loader use these
 * exact objects, so the two gates cannot drift (security-design "Two gates,
 * one schema" and review fix 1).
 *
 * Every object is strict: an unknown key, `kind` included, is refused. A note
 * refuses `workAnchor` and `workedStep`.
 */

export const GIST_MAX = 200;

export const WORK_ANCHORS = ['#agent-graph', '#loop'] as const;
export type WorkAnchor = (typeof WORK_ANCHORS)[number];

/**
 * The method titles, in the order Home shows them (mockups M4; u7 BR1.12).
 * Home's method cards and the GitHub profile README both read this one
 * constant, so the two can never name a method differently.
 */
export const METHOD_TITLES = {
  '#agent-graph': 'Agent graph',
  '#loop': 'Loop',
} as const satisfies Record<WorkAnchor, string>;

/** The message for a date that YAML read as a date instead of as written text. */
export const DATE_QUOTES_MESSAGE = "write the date in quotes, 'YYYY-MM-DD'";

const DATE_SHAPE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_SHAPE_MESSAGE = "must be a date written as 'YYYY-MM-DD'";

/** True when `value` is `YYYY-MM-DD` and names a day that exists (no 30 February). */
export function isRealDate(value: string): boolean {
  const match = DATE_SHAPE.exec(value);
  if (match === null) {
    return false;
  }
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/** True when `value` parses as a URL with the `https:` scheme. */
export function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function text(what: string) {
  return z.string({
    error: (issue) => (issue.input === undefined ? `${what} is required` : `${what} must be text`),
  });
}

const nonEmpty = (what: string) => text(what).trim().min(1, `${what} must not be empty`);

const writtenDate = z
  .string({
    error: (issue) => {
      if (issue.input instanceof Date) {
        return DATE_QUOTES_MESSAGE;
      }
      return issue.input === undefined ? 'date is required' : DATE_SHAPE_MESSAGE;
    },
  })
  .regex(DATE_SHAPE, DATE_SHAPE_MESSAGE)
  .refine(isRealDate, { message: 'date is not a real calendar date' });

export const sourceSchema = z.strictObject({
  label: nonEmpty('label'),
  href: text('href').refine(isHttpsUrl, { message: 'href must be an https:// link' }).optional(),
  note: nonEmpty('note').optional(),
});

const shared = {
  title: nonEmpty('title'),
  date: writtenDate,
  gist: nonEmpty('gist')
    .max(GIST_MAX, `gist must be at most ${GIST_MAX} characters`)
    .refine((gist) => !/[\r\n]/.test(gist), { message: 'gist must be one line' }),
  sources: z.array(sourceSchema).optional(),
  featured: z.boolean().default(false),
  draft: z.boolean().default(false),
};

export const noteFrontMatter = z.strictObject(shared);

export const guideFrontMatter = z.strictObject({
  ...shared,
  workAnchor: z.enum(WORK_ANCHORS, {
    error: (issue) =>
      issue.input === undefined
        ? 'workAnchor is required'
        : `workAnchor must be one of ${WORK_ANCHORS.map((anchor) => `'${anchor}'`).join(', ')}`,
  }),
  workedStep: nonEmpty('workedStep').optional(),
});

export type NoteFrontMatter = z.infer<typeof noteFrontMatter>;
export type GuideFrontMatter = z.infer<typeof guideFrontMatter>;
export type Source = z.infer<typeof sourceSchema>;
