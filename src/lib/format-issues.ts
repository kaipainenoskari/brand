import type { z } from 'zod';

/**
 * Turns schema issues into one message that names the file and the path of
 * each bad field, e.g. `src/data/brand.yaml: claims.0.label: must not be empty`.
 */
export function formatIssues(file: string, error: z.ZodError): string {
  const lines = error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.map(String).join('.') : '(root)';
    return `  ${path}: ${issue.message}`;
  });
  return `${file} is invalid:\n${lines.join('\n')}`;
}
