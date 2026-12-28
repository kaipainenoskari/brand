import { DRAFT_PREFIX } from '../../brand/schema.ts';
import { OUT_FILES } from '../../github/render.ts';
import {
  draftLink,
  EVERY_PAGE,
  LINK,
  mismatch,
  noContactLink,
  notFound,
  PAGE_MISSING,
  README_LABELS,
  WHAT,
} from '../copy.ts';
import { quote, readReadme, sameUrl, type ReadmeLink } from '../text.ts';
import type { ItemCheck, ItemProblem, PageFacts } from '../types.ts';
import { isMissing, need, needPage, pageFile } from './need.ts';

/** The pages that must be in the build for this item to mean anything (BR5.1). */
const MAIN_PAGES = ['/', '/guides', '/work', '/about'] as const;

const isDraft = (value: string) => value.startsWith(DRAFT_PREFIX);

interface ContactLink {
  marker: string;
  what: string;
  expected: string;
  path: string;
}

/** Every marked link on one page. About has two groups, so each one is compared. */
function pageProblems(page: PageFacts, wanted: readonly ContactLink[]): string[] {
  const problems = wanted.flatMap(({ marker, what, expected, path }) => {
    if (isDraft(expected)) {
      return [draftLink(what, path)];
    }
    const found = page.links.filter((link) => link.marker === marker);
    if (found.length === 0) {
      return [notFound(what)];
    }
    return found
      .filter((link) => !sameUrl(link.href, expected))
      .map((link) => mismatch(what, quote(link.href), quote(expected)));
  });
  return [...new Set(problems)];
}

/** The origin the README links to. A draft stays as it is: `TODO: ...` reads as an address with origin "null". */
function originOf(address: string): string {
  if (isDraft(address)) {
    return address;
  }
  try {
    return new URL(address).origin;
  } catch {
    return address;
  }
}

/**
 * The README's Contact line has a link to `expected`; a link with that label
 * must lead there. While `expected` is a draft, any such link has nothing to match.
 */
function contactProblems(
  contact: readonly ReadmeLink[],
  label: string,
  name: string,
  what: string,
  expected: string,
  path: string,
): string[] {
  const draft = isDraft(expected);
  if (!draft && contact.some((link) => sameUrl(link.href, expected))) {
    return [];
  }
  const labelled = contact.find((link) => link.text === label);
  if (labelled === undefined) {
    return [noContactLink(name)];
  }
  return [draft ? draftLink(what, path) : mismatch(what, quote(labelled.href), quote(expected))];
}

/** Item 4: the site, the GitHub profile and LinkedIn link to each other (u9 BR5.1 to BR5.4). */
export const linksItem: ItemCheck = (inputs) => {
  const { links } = need(inputs.brand).data.profile;
  const { pages, unreadable } = need(inputs.pages);
  const readme = readReadme(need(inputs.readme));
  const { website } = need(inputs.fields);
  const problems: ItemProblem[] = [];

  for (const id of MAIN_PAGES) {
    const page = needPage({ pages, unreadable }, id);
    if (isMissing(page)) {
      problems.push(page);
    }
  }
  for (const id of unreadable) {
    if (!MAIN_PAGES.some((main) => main === id)) {
      problems.push({ place: pageFile(id), message: PAGE_MISSING });
    }
  }

  const wanted: ContactLink[] = [
    {
      marker: 'contact-github',
      what: LINK.github,
      expected: links.github,
      path: 'profile.links.github',
    },
    {
      marker: 'contact-linkedin',
      what: LINK.linkedin,
      expected: links.linkedin,
      path: 'profile.links.linkedin',
    },
  ];
  // The same problem on every page is reported once.
  const filesByMessage = new Map<string, string[]>();
  for (const page of pages.values()) {
    for (const message of pageProblems(page, wanted)) {
      filesByMessage.set(message, [...(filesByMessage.get(message) ?? []), page.file]);
    }
  }
  for (const [message, files] of filesByMessage) {
    const places = files.length === pages.size && files.length > 1 ? [EVERY_PAGE] : files;
    problems.push(...places.map((place) => ({ place, message })));
  }

  if (isDraft(links.site)) {
    problems.push({
      place: OUT_FILES.fields,
      message: draftLink(WHAT.website, 'profile.links.site'),
    });
  } else if (!sameUrl(website, links.site)) {
    problems.push({
      place: OUT_FILES.fields,
      message: mismatch(WHAT.website, quote(website), quote(links.site)),
    });
  }
  const contact = [
    ...contactProblems(
      readme.contact,
      README_LABELS.linkedin,
      README_LABELS.linkedin,
      LINK.linkedin,
      links.linkedin,
      'profile.links.linkedin',
    ),
    ...contactProblems(
      readme.contact,
      README_LABELS.site,
      README_LABELS.site.toLowerCase(),
      LINK.site,
      originOf(links.site),
      'profile.links.site',
    ),
  ];
  problems.push(...contact.map((message) => ({ place: OUT_FILES.readme, message })));
  return { problems, notes: [] };
};
