import { GUIDES_DIR, pieceHref } from '../../writing/paths.ts';
import { scanLines } from '../../writing/scan.ts';
import { IN_THIS_BUILD, splitGuide } from '../../writing/split.ts';
import { findTerms } from '../../writing/terms.ts';
import type { Guide } from '../../writing/types.ts';
import {
  brokenLink,
  couldNotCheck,
  noGuideLink,
  notFound,
  nothingToCompare,
  notHttps,
  noWorkLink,
  termInGeneral,
  WHAT,
  WORKED_STEPS_NOTE,
} from '../copy.ts';
import { errorText, quote, sameTarget } from '../text.ts';
import type { ItemCheck, ItemProblem, LinkFacts, PageFacts, PagesFacts } from '../types.ts';
import { isMissing, need, needPage } from './need.ts';

/** BR7.3: what is wrong with one link in "In this build", or undefined. Nothing is fetched. */
function linkProblem(link: LinkFacts, pages: PagesFacts): string | undefined {
  const href = quote(link.href);
  if (link.target !== null) {
    const page = pages.pages.get(link.target.page);
    const { anchor } = link.target;
    return page !== undefined && (anchor === null || page.ids.has(anchor))
      ? undefined
      : brokenLink(href);
  }
  if (/^https:\/\//i.test(link.href)) {
    return undefined;
  }
  // No target and no scheme: the address can't be read, such as a broken % code.
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(link.href) ? notHttps(href) : brokenLink(href);
}

/** BR7.1, BR7.3: a guide's built page. */
function guidePageProblems(guide: Guide, page: PageFacts, pages: PagesFacts): string[] {
  const work = `/record/${guide.workAnchor}`;
  const problems: string[] = [];
  if (
    !page.links.some((link) => link.marker === 'see-work-link' && sameTarget(link.target, work))
  ) {
    problems.push(noWorkLink(work));
  }
  // Without the heading no link below would be looked at, and the item would pass by default (BR1.8).
  if (!page.h2s.includes(IN_THIS_BUILD)) {
    problems.push(notFound(WHAT.inThisBuild));
  }
  for (const link of page.links.filter((one) => one.section?.text === IN_THIS_BUILD)) {
    const problem = linkProblem(link, pages);
    if (problem !== undefined) {
      problems.push(problem);
    }
  }
  const records = page.recordProblems;
  return [...problems, ...(records.ok ? records.value : [couldNotCheck(errorText(records.error))])];
}

/** BR7.2: AI-DLC terms in the general part, with their line in the file. */
function termProblems(
  guide: Guide,
  starts: ReadonlyMap<string, number>,
  terms: readonly string[],
): string[] {
  const lines = scanLines(guide.body, starts.get(guide.file) ?? 1);
  return findTerms(splitGuide(guide.file, lines).general, terms).map((hit) =>
    termInGeneral(hit.line, quote(hit.term)),
  );
}

/** Item 6: guides and the full record link both ways, and each guide stands alone (u9 BR7.1 to BR7.4). */
export const guidesItem: ItemCheck = (inputs) => {
  const { guides } = need(inputs.writing);
  const terms = need(inputs.terms);
  const starts = need(inputs.guideStarts);
  const pages = need(inputs.pages);
  const problems: ItemProblem[] = [];
  if (guides.length === 0) {
    problems.push({ place: GUIDES_DIR, message: nothingToCompare(WHAT.guides) });
  }
  const work = needPage(pages, '/record');
  if (isMissing(work)) {
    problems.push(work);
  }
  for (const guide of guides) {
    const href = pieceHref(guide.slug);
    const page = needPage(pages, `/guides/${guide.slug}`);
    if (isMissing(page)) {
      problems.push(page);
    } else {
      const found = guidePageProblems(guide, page, pages);
      problems.push(...found.map((message) => ({ place: page.file, message })));
    }
    if (
      !isMissing(work) &&
      !work.links.some(
        (link) =>
          link.marker === 'guide-back-link' &&
          link.section?.id === guide.workAnchor.slice(1) &&
          sameTarget(link.target, href),
      )
    ) {
      problems.push({ place: work.file, message: noGuideLink(guide.workAnchor, href) });
    }
    const hits = termProblems(guide, starts, terms);
    problems.push(...hits.map((message) => ({ place: guide.file, message })));
  }
  return { problems, notes: [WORKED_STEPS_NOTE] };
};
