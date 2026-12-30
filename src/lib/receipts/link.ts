import { COMMIT_PATTERN, isSafeSourcePath, type Receipt } from './schema.ts';

/** The public repository the receipt links point into (functional-design Q4, Q5). */
export const REPO_URL = 'https://github.com/kaipainenoskari/brand';

function checkedParts(commit: string, sourcePath: string): void {
  if (!COMMIT_PATTERN.test(commit)) {
    throw new Error(`Build commit ${JSON.stringify(commit)} is not 40 lowercase hex characters`);
  }
  if (!isSafeSourcePath(sourcePath)) {
    throw new Error(
      `Receipt source path ${JSON.stringify(sourcePath)} is not a safe repo-relative path`,
    );
  }
}

/**
 * Builds the link to a record file at the build commit (`/blob/`, R-22) from
 * fixed parts only. Anything that is not a 40-hex commit or a safe
 * repo-relative path stops the build.
 */
export function buildRecordUrl(commit: string, sourcePath: string): string {
  checkedParts(commit, sourcePath);
  return `${REPO_URL}/blob/${commit}/${sourcePath}`;
}

/** Builds the link to a record folder at the build commit (`/tree/`, R-22), with the same refusals. */
export function buildRecordTreeUrl(commit: string, folderPath: string): string {
  checkedParts(commit, folderPath);
  return `${REPO_URL}/tree/${commit}/${folderPath}`;
}

/**
 * A receipt's record link (R-22): `stages-done` comes from one file and links
 * with `/blob/`; the aggregate counts come from the record folder and link
 * with `/tree/`.
 */
export function receiptHref(commit: string, receipt: Pick<Receipt, 'key' | 'sourcePath'>): string {
  return receipt.key === 'stages-done'
    ? buildRecordUrl(commit, receipt.sourcePath)
    : buildRecordTreeUrl(commit, receipt.sourcePath);
}
