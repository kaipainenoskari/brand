import { MANUAL_ITEMS } from '../linkedin/copy.ts';
import { render } from '../linkedin/render.ts';
import {
  BEFORE_ANNOUNCING,
  CONTENT_REVIEW,
  CONTENT_REVIEW_GUIDE,
  deleteLeftovers,
  FAVICON,
  GROUP_TITLES,
  leftoversNotListed,
  LINKEDIN_LINKS,
  NO_LEFTOVERS,
  sectionByHand,
  sectionsNotListed,
  TAG,
} from './copy.ts';
import { need } from './items/need.ts';
import { errorText, quote } from './text.ts';
import type { ByHandGroup, LaunchInputs } from './types.ts';

/**
 * The by-hand list (u9 BR11.1, BR11.2): every job only Oskari can do, in four
 * fixed groups. It never fails the check, and a leftover file is named, never
 * deleted. Pure.
 */

type Line = ByHandGroup['lines'][number];

const box = (text: string): Line => ({ text, box: true });
const note = (text: string): Line => ({ text, box: false });

/** One line per section of `out/linkedin.md`, in U8's order; each experience entry is one section. */
function sectionLines(inputs: LaunchInputs): Line[] {
  try {
    const { fields } = render(need(inputs.brand), need(inputs.writing), need(inputs.snapshot));
    const sections = new Map<string, string>();
    for (const { fieldKey, section } of fields) {
      // `experience/<id>/title` and its other parts belong to one section.
      sections.set(fieldKey.split('/').slice(0, 2).join('/'), section);
    }
    return [...sections.values()].map((section) => box(sectionByHand(quote(section))));
  } catch (error) {
    return [note(sectionsNotListed(errorText(error)))];
  }
}

function leftoverLine({ leftovers }: LaunchInputs): Line {
  if (!leftovers.ok) {
    return note(leftoversNotListed(errorText(leftovers.error)));
  }
  return leftovers.value.length === 0 ? note(NO_LEFTOVERS) : box(deleteLeftovers(leftovers.value));
}

export function byHandGroups(inputs: LaunchInputs): ByHandGroup[] {
  return [
    {
      title: GROUP_TITLES.linkedin,
      lines: [
        ...sectionLines(inputs),
        ...MANUAL_ITEMS.map((item) =>
          box(item.note === undefined ? item.label : `${item.label}: ${item.note}`),
        ),
        box(LINKEDIN_LINKS),
      ],
    },
    { title: GROUP_TITLES.announcing, lines: BEFORE_ANNOUNCING.map(box) },
    {
      title: GROUP_TITLES.content,
      lines: [note(CONTENT_REVIEW_GUIDE), ...CONTENT_REVIEW.map((entry) => box(entry.text))],
    },
    { title: GROUP_TITLES.housekeeping, lines: [leftoverLine(inputs), box(FAVICON), box(TAG)] },
  ];
}
