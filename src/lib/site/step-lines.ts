import { readFile } from 'node:fs/promises';
import { parseDocument } from 'yaml';
import { z } from 'zod';
import type { LoopLap, TimelineStep } from '../receipts/schema.ts';
import { SiteError, type StepLines } from './types.ts';

/**
 * The Work page's hand-written words (BR4.1, BR4.2; decision 11):
 * `src/data/step-lines.yaml`. The file is parsed with `yaml` in its default
 * safe mode (no custom tags), then checked with a strict schema. Every
 * `units` and `lines` value is one line of at most 100 characters; story
 * paragraphs are single lines with no length cap (plan contradiction 10).
 */

export const STEP_LINES_PATH = 'src/data/step-lines.yaml';
export const STEP_LINE_MAX = 100;
const DRAFT = 'TODO:';

const singleLine = z
  .string()
  .trim()
  .min(1, 'must not be empty')
  .refine((text) => !/[\r\n]/.test(text), { message: 'must be one line' });
const shortLine = singleLine.refine((text) => text.length <= STEP_LINE_MAX, {
  message: `must be at most ${STEP_LINE_MAX} characters`,
});

export const stepLinesSchema = z.strictObject({
  story: z.array(singleLine).default([]),
  units: z.record(z.string(), shortLine).default({}),
  lines: z.record(z.string(), shortLine).default({}),
  problems: z.record(z.string(), singleLine).default({}),
});

function isMissingFile(cause: unknown): boolean {
  return typeof cause === 'object' && cause !== null && 'code' in cause && cause.code === 'ENOENT';
}

/**
 * Loads the step lines. A missing file reads as empty. A read, parse or
 * schema failure throws one `SiteError` naming the file and each field path.
 */
export async function loadStepLines(path: string = STEP_LINES_PATH): Promise<StepLines> {
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch (cause) {
    if (isMissingFile(cause)) {
      return { story: [], units: {}, lines: {}, problems: {} };
    }
    throw new SiteError([{ file: path, message: `cannot read the file: ${String(cause)}` }]);
  }
  return parseStepLines(path, text);
}

/** Parses and checks the file's text; see `loadStepLines`. */
export function parseStepLines(path: string, text: string): StepLines {
  const doc = parseDocument(text);
  const yamlProblems = [...doc.errors, ...doc.warnings];
  if (yamlProblems.length > 0) {
    throw new SiteError(
      yamlProblems.map((problem) => ({
        file: path,
        message: `not valid YAML: ${problem.message}`,
      })),
    );
  }
  const raw: unknown = doc.toJS() ?? {};
  const result = stepLinesSchema.safeParse(raw);
  if (!result.success) {
    throw new SiteError(
      result.error.issues.map((issue) => ({
        file: path,
        field: issue.path.length > 0 ? issue.path.map(String).join('.') : '(root)',
        message: issue.message,
      })),
    );
  }
  return result.data;
}

/** A step's line, or null when it has none or it is still a `TODO:` draft (BR4.2). */
export function stepLineFor(lines: StepLines, stepKey: string): string | null {
  const line = lines.lines[stepKey];
  if (line === undefined || line.startsWith(DRAFT)) {
    return null;
  }
  return line;
}

/**
 * The step-line warnings (BR4.2): one per step without a line, one per draft
 * line, and one per line for a step that is not in the export.
 */
export function stepLineWarnings(
  lines: StepLines,
  timeline: readonly Pick<TimelineStep, 'stepKey'>[],
  file: string = STEP_LINES_PATH,
): string[] {
  const warnings: string[] = [];
  const known = new Set(timeline.map((step) => step.stepKey));
  for (const { stepKey } of timeline) {
    const line = lines.lines[stepKey];
    if (line === undefined) {
      warnings.push(`site: no step line for ${stepKey} in ${file}`);
    } else if (line.startsWith(DRAFT)) {
      warnings.push(`site: draft step line for ${stepKey} in ${file}`);
    }
  }
  for (const key of Object.keys(lines.lines)) {
    if (!known.has(key)) {
      warnings.push(`site: step line for unknown step ${key}`);
    }
  }
  return warnings;
}

/**
 * One warning per check that found problems and has no plain sentence, and one
 * per sentence for a check that passed or is not in the export.
 */
export function problemLineWarnings(
  lines: StepLines,
  laps: readonly Pick<LoopLap, 'lapRef' | 'verdict'>[],
  file: string = STEP_LINES_PATH,
): string[] {
  const failed = new Set(laps.filter((lap) => lap.verdict !== 'READY').map((lap) => lap.lapRef));
  return [
    ...[...failed]
      .filter((ref) => lines.problems[ref] === undefined)
      .map((ref) => `site: no problem line for ${ref} in ${file}`),
    ...Object.keys(lines.problems)
      .filter((ref) => !failed.has(ref))
      .map((ref) => `site: problem line for ${ref}, which found no problems or is unknown`),
  ];
}
