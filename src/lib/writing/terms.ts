import { readFile } from 'node:fs/promises';
import { parseDocument } from 'yaml';
import { z } from 'zod';
import type { ScannedLine } from './scan.ts';
import { WritingError, type WritingIssue } from './types.ts';

/**
 * The AI-DLC term list and the term finder (u4 BR2.3, BR2.6; TS-13; NFR13.1).
 *
 * The list is one YAML file, read with the core schema and warnings as errors,
 * like the brand data. A term matches case-sensitively, exactly as written,
 * when no letter or digit touches it on either side; the spaces in a phrase
 * match any run of whitespace, a line break included. Fenced code, inline
 * code, HTML comments and link URLs are never searched; link text is.
 */

export interface TermHit {
  term: string;
  /** The 1-based line in the file where the match starts. */
  line: number;
}

const termListSchema = z.strictObject({
  terms: z
    .array(z.string().trim().min(1, 'a term must not be empty'))
    .min(1, 'must list at least one term'),
});

/** Parses the term list text; never throws. A non-empty `issues` means it is unusable. */
export function parseTerms(
  file: string,
  text: string,
): { terms: string[]; issues: WritingIssue[] } {
  const doc = parseDocument(text);
  const problems = [...doc.errors, ...doc.warnings];
  if (problems.length > 0) {
    return {
      terms: [],
      issues: problems.map((problem) => ({
        severity: 'fatal',
        file,
        ...(problem.linePos === undefined ? {} : { line: problem.linePos[0].line }),
        message: `not valid YAML: ${problem.message.split('\n')[0] ?? ''}`,
      })),
    };
  }

  const result = termListSchema.safeParse(doc.toJS());
  if (!result.success) {
    return {
      terms: [],
      issues: result.error.issues.map((issue) => ({
        severity: 'fatal',
        file,
        field: issue.path.length > 0 ? issue.path.map(String).join('.') : '(root)',
        message: issue.message,
      })),
    };
  }

  const seen = new Map<string, string>();
  const issues: WritingIssue[] = [];
  result.data.terms.forEach((term, index) => {
    const key = term.toLowerCase();
    const earlier = seen.get(key);
    if (earlier !== undefined) {
      issues.push({
        severity: 'fatal',
        file,
        field: `terms.${index}`,
        message: `duplicate term '${term}' (already listed as '${earlier}')`,
      });
    }
    seen.set(key, term);
  });
  return { terms: issues.length > 0 ? [] : result.data.terms, issues };
}

/** Reads and checks the term list (BR2.6); a problem throws one `WritingError` naming the file. */
export async function loadTerms(path: string): Promise<string[]> {
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    throw new WritingError([
      { severity: 'fatal', file: path, message: `cannot read the term list: ${reason}` },
    ]);
  }
  const { terms, issues } = parseTerms(path, text);
  if (issues.length > 0) {
    throw new WritingError(issues);
  }
  return terms;
}

function blank(match: string): string {
  return ' '.repeat(match.length);
}

/** Blanks link targets: inline `](url)`, autolinks `<scheme:...>` and bare web addresses. */
export function maskUrls(text: string): string {
  return text
    .replace(/\]\([^)]*\)/g, (match) => `]${blank(match.slice(1))}`)
    .replace(/<[a-z][a-z0-9+.-]*:[^\s<>]*>/gi, blank)
    .replace(/\b(?:https?:\/\/|www\.)\S+/gi, blank);
}

function termPattern(term: string): RegExp {
  const escaped = term.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replace(/ +/g, '\\s+');
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'gu');
}

/**
 * Finds every term in the given lines (security-design contract 5). Pure.
 * Code lines stand in as a NUL, so a phrase never matches across a fence.
 * Hits come back in line order, then in list order.
 */
export function findTerms(lines: readonly ScannedLine[], terms: readonly string[]): TermHit[] {
  const starts: number[] = [];
  let offset = 0;
  const text = lines
    .map((line) => {
      starts.push(offset);
      const part = line.kind === 'code' ? '\0' : maskUrls(line.visible);
      offset += part.length + 1;
      return part;
    })
    .join('\n');

  const lineAt = (index: number): number => {
    let found = 0;
    starts.forEach((start, position) => {
      if (start <= index) {
        found = position;
      }
    });
    return lines[found]?.number ?? 0;
  };

  const hits: { term: string; line: number; order: number }[] = [];
  terms.forEach((term, order) => {
    for (const match of text.matchAll(termPattern(term))) {
      hits.push({ term, line: lineAt(match.index), order });
    }
  });
  return hits
    .sort((a, b) => a.line - b.line || a.order - b.order)
    .map(({ term, line }) => ({ term, line }));
}
