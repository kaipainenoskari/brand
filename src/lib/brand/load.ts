import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { parseDocument } from 'yaml';
import { z } from 'zod';
import { formatIssues } from '../format-issues.ts';
import { findDrafts } from './drafts.ts';
import { brandDataSchema, type BrandData } from './schema.ts';

export const BRAND_DATA_PATH = 'src/data/brand.yaml';
export const ASSETS_DIR = 'src/assets';

export interface LoadedBrandData {
  data: BrandData;
  /** The stored parenthesis form, `name(at)domain`: the only form pages and generators get. */
  displayEmail: string;
  /** The plain address, worked out in memory for the built-page check only; never written. */
  plainEmail: string;
  /** Field paths of every `TODO:` draft. */
  drafts: string[];
}

const plainEmailSchema = z.email();

/**
 * Loads and checks the brand data file (u2 functional-spec W1).
 * The YAML core schema only yields plain data; any parse error or warning
 * stops the run, and a schema, email or photo problem names the file and the
 * field path.
 */
export async function loadBrandData(path: string = BRAND_DATA_PATH): Promise<LoadedBrandData> {
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch (cause) {
    throw new Error(`Cannot read brand data file ${path}`, { cause });
  }

  const doc = parseDocument(text);
  const problems = [...doc.errors, ...doc.warnings];
  if (problems.length > 0) {
    const details = problems.map((problem) => `  ${problem.message}`).join('\n');
    throw new Error(`${path} is not valid YAML:\n${details}`);
  }

  const result = brandDataSchema.safeParse(doc.toJS());
  if (!result.success) {
    throw new Error(formatIssues(path, result.error));
  }
  const data = result.data;

  const displayEmail = data.profile.email;
  const plainEmail = displayEmail.replace('(at)', '@');
  if (!plainEmailSchema.safeParse(plainEmail).success) {
    throw new Error(`${path}: profile.email: not a valid address once (at) is read as @`);
  }

  const photo = data.profile.photo;
  if (photo !== undefined) {
    const assets = resolve(ASSETS_DIR);
    const resolved = resolve(photo.src);
    const inside = relative(assets, resolved);
    if (inside === '' || inside.split(sep)[0] === '..' || isAbsolute(inside)) {
      throw new Error(`${path}: profile.photo.src: ${photo.src} is not inside ${ASSETS_DIR}/`);
    }
    if (!existsSync(resolved)) {
      throw new Error(`${path}: profile.photo.src: ${photo.src} does not exist`);
    }
  }

  return { data, displayEmail, plainEmail, drafts: findDrafts(data) };
}
