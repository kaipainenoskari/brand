import { z } from 'zod';

/**
 * Brand data schema (u2 `entities.md`, rules R-02 to R-10, R-14, R-15).
 * Every object is strict, so an unknown key, a `location` key included, is
 * refused with its field path (NFR6.1).
 */

/** A draft is a string that starts with `TODO:` (TS-6). */
export const DRAFT_PREFIX = 'TODO:';

export const CLAIM_IDS = ['ownership', 'trust', 'applied-ai', 'scaling-to-team'] as const;

export const KEBAB_CASE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const YEAR_MONTH = /^\d{4}-(?:0[1-9]|1[0-2])$/;
/** The only stored email form: `name(at)domain` (TS-5). A plain `@` is refused. */
export const PARENTHESIS_EMAIL = /^[^\s@()]+\(at\)[^\s@()]+\.[^\s@()]+$/;
export const PHOTO_SRC = /^src\/assets\/[A-Za-z0-9._/-]+\.(?:jpe?g|webp)$/;
/** An internal site path, optionally with a `#fragment` (R-09). */
const INTERNAL_HREF = /^\/(?!\/)[A-Za-z0-9._~/-]*(?:#[A-Za-z0-9._-]+)?$/;

export const SHORT_BIO_MAX = 160;

const nonEmpty = z.string().trim().min(1, 'must not be empty');

function hasDotDotSegment(path: string): boolean {
  return path.split(/[/#]/).includes('..');
}

function isDraft(value: string): boolean {
  return value.startsWith(DRAFT_PREFIX);
}

/** True when `value` is an `https://` URL, on `host` when one is given. */
function isHttpsUrl(value: string, host?: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return url.protocol === 'https:' && (host === undefined || url.hostname === host);
}

/** An `https://` URL (optionally on one host) or a `TODO:` draft (R-15). */
function urlOrDraft(host?: string) {
  const where = host === undefined ? 'an https:// URL' : `an https://${host}/ URL`;
  return nonEmpty.refine((value) => isDraft(value) || isHttpsUrl(value, host), {
    message: `must be ${where} or a TODO: draft`,
  });
}

const yearMonth = z.string().regex(YEAR_MONTH, 'must be YYYY-MM with a month from 01 to 12');
const kebabId = z.string().regex(KEBAB_CASE, 'must be kebab-case');

/** `end`, when present, is not before `start` (R-05); the message names the entry id. */
function endNotBeforeStart(
  entry: { id: string; start: string; end?: string | undefined },
  ctx: z.RefinementCtx,
): void {
  if (entry.end !== undefined && entry.end < entry.start) {
    ctx.addIssue({
      code: 'custom',
      message: `entry "${entry.id}": end ${entry.end} must not be before start ${entry.start}`,
      path: ['end'],
    });
  }
}

/** Ids are unique within their list (R-06); the duplicate is named. */
function uniqueIds(entries: readonly { id: string }[], ctx: z.RefinementCtx): void {
  const seen = new Set<string>();
  entries.forEach((entry, index) => {
    if (seen.has(entry.id)) {
      ctx.addIssue({
        code: 'custom',
        message: `duplicate id "${entry.id}"`,
        path: [index, 'id'],
      });
    }
    seen.add(entry.id);
  });
}

export const photoSchema = z.strictObject({
  src: z
    .string()
    .regex(PHOTO_SRC, 'must be a .jpg, .jpeg or .webp path under src/assets/')
    .refine((src) => !hasDotDotSegment(src), { message: 'must not contain a ".." segment' }),
  alt: nonEmpty,
});

export const linksSchema = z.strictObject({
  github: urlOrDraft('github.com'),
  linkedin: urlOrDraft('www.linkedin.com'),
  site: urlOrDraft(),
});

export const profileSchema = z.strictObject({
  handle: kebabId,
  name: nonEmpty,
  identityLine: nonEmpty,
  currentRole: nonEmpty,
  nowLine: nonEmpty,
  shortBio: nonEmpty.max(SHORT_BIO_MAX, `must be at most ${SHORT_BIO_MAX} characters`),
  longBio: nonEmpty,
  atSmartly: nonEmpty,
  outsideWork: nonEmpty.optional(),
  email: z
    .string()
    .regex(PARENTHESIS_EMAIL, 'must be stored only in the parenthesis form name(at)domain'),
  photo: photoSchema.optional(),
  links: linksSchema,
});

export const claimLinkSchema = z.strictObject({
  text: nonEmpty,
  href: z
    .string()
    .regex(INTERNAL_HREF, 'must be an internal site path starting with / and no scheme')
    .refine((href) => !hasDotDotSegment(href), { message: 'must not contain a ".." segment' }),
});

export const claimSchema = z.strictObject({
  id: z.enum(CLAIM_IDS),
  label: nonEmpty,
  statement: nonEmpty,
  summary: nonEmpty,
  receiptKeys: z.array(kebabId).superRefine((keys, ctx) => {
    const seen = new Set<string>();
    keys.forEach((key, index) => {
      if (seen.has(key)) {
        ctx.addIssue({ code: 'custom', message: `duplicate receipt key "${key}"`, path: [index] });
      }
      seen.add(key);
    });
  }),
  link: claimLinkSchema,
});

export const experienceEntrySchema = z
  .strictObject({
    id: kebabId,
    organisation: nonEmpty,
    role: nonEmpty,
    start: yearMonth,
    end: yearMonth.optional(),
    summary: nonEmpty,
  })
  .superRefine(endNotBeforeStart);

export const educationEntrySchema = z
  .strictObject({
    id: kebabId,
    degree: nonEmpty,
    institution: nonEmpty,
    minor: nonEmpty.optional(),
    start: yearMonth,
    end: yearMonth.optional(),
  })
  .superRefine(endNotBeforeStart);

export const projectMentionSchema = z.strictObject({
  id: kebabId,
  name: nonEmpty,
  oneLine: nonEmpty,
  url: urlOrDraft(),
});

export const brandDataSchema = z.strictObject({
  profile: profileSchema,
  claims: z.array(claimSchema).superRefine((claims, ctx) => {
    const found = claims.map((claim) => claim.id);
    const matches =
      found.length === CLAIM_IDS.length && found.every((id, index) => id === CLAIM_IDS[index]);
    if (!matches) {
      ctx.addIssue({
        code: 'custom',
        message: `claims must be exactly ${CLAIM_IDS.join(', ')} in that order; found ${found.length > 0 ? found.join(', ') : 'none'}`,
      });
    }
  }),
  experience: z
    .array(experienceEntrySchema)
    .min(1, 'must list at least one entry')
    .superRefine(uniqueIds),
  education: z
    .array(educationEntrySchema)
    .min(1, 'must list at least one entry')
    .superRefine(uniqueIds),
  projects: z.array(projectMentionSchema).superRefine(uniqueIds),
});

export type BrandData = z.infer<typeof brandDataSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type Photo = z.infer<typeof photoSchema>;
export type Links = z.infer<typeof linksSchema>;
export type Claim = z.infer<typeof claimSchema>;
export type ClaimId = Claim['id'];
export type ClaimLink = z.infer<typeof claimLinkSchema>;
export type ExperienceEntry = z.infer<typeof experienceEntrySchema>;
export type EducationEntry = z.infer<typeof educationEntrySchema>;
export type ProjectMention = z.infer<typeof projectMentionSchema>;
