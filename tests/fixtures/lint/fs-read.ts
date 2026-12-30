// Lint fixture: a plain local file read, which the receipts command may do.
import { readFile } from 'node:fs/promises';

export async function readRecord(path: string): Promise<string> {
  return readFile(path, 'utf8');
}
