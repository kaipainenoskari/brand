import { OUT_FILES } from '../../github/render.ts';
import { currentEntryIndex } from '../../linkedin/fields.ts';
import {
  BRAND_FILE,
  mismatch,
  NO_CURRENT_POSITION,
  notFound,
  nothingToCompare,
  rowMissing,
  rowName,
  WHAT,
} from '../copy.ts';
import { normalise, quote, readReadme } from '../text.ts';
import type { ItemCheck, ItemProblem } from '../types.ts';
import { isMissing, need, needPage } from './need.ts';

/** Item 1: the identity line, the current role, and the GitHub name and bio (u9 BR2.2 to BR2.5). */
export const identityItem: ItemCheck = (inputs) => {
  const { profile, experience } = need(inputs.brand).data;
  const pages = need(inputs.pages);
  const readme = readReadme(need(inputs.readme));
  const fields = need(inputs.fields);
  const problems: ItemProblem[] = [];

  /** `found` is null when the page or file has no such line. */
  const compare = (place: string, what: string, found: string | null, expected: string): void => {
    if (found === null) {
      problems.push({ place, message: notFound(what) });
    } else if (normalise(found) !== normalise(expected)) {
      problems.push({ place, message: mismatch(what, quote(found), quote(expected)) });
    }
  };

  const home = needPage(pages, '/');
  if (isMissing(home)) {
    problems.push(home);
  } else {
    compare(home.file, WHAT.identityLine, home.h1, profile.identityLine);
  }
  compare(OUT_FILES.readme, WHAT.identityLine, readme.identity, profile.identityLine);

  const about = needPage(pages, '/about');
  if (isMissing(about)) {
    problems.push(about);
  }
  const index = currentEntryIndex(experience);
  const current = index === undefined ? undefined : experience[index];
  if (experience.length === 0) {
    problems.push({ place: BRAND_FILE, message: nothingToCompare(WHAT.experience) });
  } else if (current === undefined) {
    problems.push({ place: BRAND_FILE, message: NO_CURRENT_POSITION });
  } else {
    const { currentRole } = profile;
    compare(BRAND_FILE, rowName('experience', current.id, 'role'), current.role, currentRole);
    if (!isMissing(about)) {
      const row = about.rows.find((one) => one.kind === 'experience' && one.id === current.id);
      if (row === undefined) {
        problems.push({
          place: about.file,
          message: rowMissing(rowName('experience', current.id)),
        });
      } else {
        const title = rowName('experience', current.id, 'title');
        compare(about.file, title, row.title[0] ?? null, currentRole);
      }
    }
    compare(OUT_FILES.readme, WHAT.nowLine, readme.now, currentRole);
  }

  compare(OUT_FILES.fields, WHAT.name, fields.name, profile.name);
  compare(OUT_FILES.fields, WHAT.bio, fields.bio, profile.shortBio);
  return { problems, notes: [] };
};
