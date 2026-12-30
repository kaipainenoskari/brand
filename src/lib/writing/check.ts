import { isSlug } from './paths.ts';
import { scanLines, type ScannedLine } from './scan.ts';
import { WORK_ANCHORS, type GuideFrontMatter, type NoteFrontMatter } from './schema.ts';
import { linesText, splitGuide } from './split.ts';
import { findTerms } from './terms.ts';
import type { Kind, WritingIssue } from './types.ts';

/**
 * The writing rules that need the raw text, line numbers or other files
 * (u4 BR1.3, BR1.4, BR1.6 to BR1.12, BR2.1 to BR2.5; TS-12). Every check is
 * pure, never throws, and gives each issue its file and its line or field
 * (security-design "Collect, then fail once"; NFR10.12).
 */

export const DRAFT_MARK = 'TODO:';

/** `<phase>/<stage>#<n>` or `construction/<unit>/<stage>#<n>`: lower-case slugs, n >= 1 (BR2.4). */
export const WORKED_STEP =
  /^(?:construction\/[a-z0-9]+(?:-[a-z0-9]+)*|[a-z0-9]+(?:-[a-z0-9]+)*)\/[a-z0-9]+(?:-[a-z0-9]+)*#[1-9][0-9]*$/;

/** A plain `name@domain` address; the parenthesis form `name(at)domain` has no `@` (BR1.12). */
const PLAIN_EMAIL =
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}(?![A-Za-z0-9-])/;
const MAILTO = /mailto:/i;
const UTM = /[?&]utm_/i;
/** Raw markup the body may not hold outside code (BR1.11). */
const RISKY_MARKUP = /<script|<iframe|<style|<[a-z][^>]*\sstyle\s*=/i;

/** What BR1.12 finds in a piece of text, or undefined when it is clean. */
export function privacyProblem(text: string): string | undefined {
  if (PLAIN_EMAIL.test(text)) {
    return 'a plain email address; write it as name(at)domain';
  }
  if (MAILTO.test(text)) {
    return 'a mailto: link';
  }
  if (UTM.test(text)) {
    return 'a link with a utm_ tracking parameter';
  }
  return undefined;
}

/** Every string in the front matter with its field path, such as `sources.0.label`. */
function frontMatterStrings(value: unknown, path = ''): { field: string; text: string }[] {
  if (typeof value === 'string') {
    return [{ field: path, text: value }];
  }
  const join = (key: string | number) => (path === '' ? String(key) : `${path}.${key}`);
  if (Array.isArray(value)) {
    return value.flatMap((item: unknown, index) => frontMatterStrings(item, join(index)));
  }
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value).flatMap(([key, item]) => frontMatterStrings(item, join(key)));
  }
  return [];
}

function bodyChecks(file: string, lines: readonly ScannedLine[], draft: boolean): WritingIssue[] {
  const issues: WritingIssue[] = [];
  const fatal = (line: number, message: string) =>
    issues.push({ severity: 'fatal', file, line, message });

  for (const line of lines) {
    if (line.kind !== 'code') {
      if (!draft && line.raw.includes(DRAFT_MARK)) {
        fatal(line.number, `a published piece holds '${DRAFT_MARK}'; finish it or set draft: true`);
      }
      if (line.level === 1 && (line.kind === 'heading' || line.kind === 'setext-underline')) {
        const at = line.kind === 'heading' ? line.number : line.number - 1;
        fatal(at, "a level-1 heading; the title is the page's one h1, so start at '##'");
      }
      const found = RISKY_MARKUP.exec(line.noCode)?.[0];
      const markup = found?.startsWith('<') && /\sstyle\s*=$/i.test(found) ? 'style=' : found;
      if (markup !== undefined) {
        fatal(line.number, `raw '${markup}' markup; only plain Markdown is allowed`);
      }
    }
    const privacy = privacyProblem(line.raw);
    if (privacy !== undefined) {
      fatal(line.number, privacy);
    }
  }
  return issues;
}

/**
 * Checks one piece (security-design contract 2): its front matter, already
 * parsed by the schema, and its raw body. `bodyLine` is the file line the
 * body starts on, so every issue names the line in the file.
 */
export function checkPiece(
  file: string,
  frontMatter: GuideFrontMatter | NoteFrontMatter,
  body: string,
  kind: Kind,
  terms: readonly string[],
  bodyLine = 1,
): WritingIssue[] {
  const issues: WritingIssue[] = [];
  const fatal = (message: string, place: { line?: number; field?: string } = {}) =>
    issues.push({ severity: 'fatal', file, ...place, message });
  const warn = (message: string, place: { line?: number } = {}) =>
    issues.push({ severity: 'warning', file, ...place, message });

  // Front matter: published placeholders (BR1.8) and private details (BR1.12).
  for (const { field, text } of frontMatterStrings(frontMatter)) {
    const placeholder = field === 'title' || field === 'gist' || /^sources\.\d+\./.test(field);
    if (!frontMatter.draft && placeholder && text.includes(DRAFT_MARK)) {
      fatal(`a published piece holds '${DRAFT_MARK}'; finish it or set draft: true`, { field });
    }
    const privacy = privacyProblem(text);
    if (privacy !== undefined) {
      fatal(privacy, { field });
    }
  }

  // The body (BR1.6, BR1.8, BR1.10 to BR1.12).
  const lines = scanLines(body, bodyLine);
  if (body.trim() === '') {
    fatal('the body is empty');
  }
  issues.push(...bodyChecks(file, lines, frontMatter.draft));

  // Guides only (BR2.1, BR1.6, BR2.4, BR2.5, BR2.3).
  if (kind === 'guide' && 'workAnchor' in frontMatter) {
    const split = splitGuide(file, lines);
    issues.push(...split.issues);
    if (split.issues.length === 0 && body.trim() !== '') {
      if (linesText(split.general).trim() === '') {
        fatal("the general part before '## In this build' is empty");
      }
      if (linesText(split.inThisBuild).trim() === '') {
        fatal("the part after '## In this build' is empty");
      }
    }
    const step = frontMatter.workedStep;
    if (step !== undefined && !WORKED_STEP.test(step)) {
      fatal(
        `'${step}' is not an export step key: use <phase>/<stage>#<n> or construction/<unit>/<stage>#<n>`,
        { field: 'workedStep' },
      );
    }
    if (frontMatter.workAnchor === '#loop' && step === undefined) {
      fatal("the guide for '#loop' must name its worked step", { field: 'workedStep' });
    }
    for (const hit of findTerms(split.general, terms)) {
      warn(`AI-DLC term '${hit.term}' in the general part of ${file}`, { line: hit.line });
    }
  }

  // Warnings (BR1.4, BR1.7).
  if ((frontMatter.sources ?? []).length === 0) {
    warn(`no sources in ${file}`);
  }
  if (frontMatter.draft) {
    warn(`draft at ${file}`);
  }
  return issues;
}

/** What the cross-file rules need to know about each file. */
export interface PieceSummary {
  file: string;
  slug: string;
  kind: Kind;
  /** Only for a guide whose front matter passed the schema. */
  workAnchor?: string;
}

/**
 * The cross-file rules (security-design contract 2): kebab-case unique slugs
 * across guides and notes (BR1.3), and one guide per Work anchor once there is
 * any guide (BR2.2). A repeat is reported on the later file and names the
 * earlier one.
 */
export function checkAll(pieces: readonly PieceSummary[]): WritingIssue[] {
  const issues: WritingIssue[] = [];
  const slugs = new Map<string, string>();
  const anchors = new Map<string, string>();

  for (const piece of pieces) {
    if (!isSlug(piece.slug)) {
      issues.push({
        severity: 'fatal',
        file: piece.file,
        message: `the file name '${piece.slug}' is not kebab-case (a-z, 0-9 and single dashes)`,
      });
    }
    const sameSlug = slugs.get(piece.slug);
    if (sameSlug !== undefined) {
      issues.push({
        severity: 'fatal',
        file: piece.file,
        message: `the slug '${piece.slug}' is also used by ${sameSlug}`,
      });
    } else {
      slugs.set(piece.slug, piece.file);
    }

    if (piece.kind === 'guide' && piece.workAnchor !== undefined) {
      const sameAnchor = anchors.get(piece.workAnchor);
      if (sameAnchor !== undefined) {
        issues.push({
          severity: 'fatal',
          file: piece.file,
          field: 'workAnchor',
          message: `workAnchor '${piece.workAnchor}' is also used by ${sameAnchor}`,
        });
      } else {
        anchors.set(piece.workAnchor, piece.file);
      }
    }
  }

  const firstGuide = pieces.find((piece) => piece.kind === 'guide' && piece.workAnchor);
  if (firstGuide !== undefined) {
    const folder = firstGuide.file.slice(0, firstGuide.file.lastIndexOf('/') + 1) || '.';
    for (const anchor of WORK_ANCHORS) {
      if (!anchors.has(anchor)) {
        issues.push({
          severity: 'fatal',
          file: folder,
          field: 'workAnchor',
          message: `no guide uses workAnchor '${anchor}'; each Work section has exactly one guide`,
        });
      }
    }
  }
  return issues;
}
