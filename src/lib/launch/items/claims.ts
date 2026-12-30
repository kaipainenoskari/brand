import type { Claim } from '../../brand/schema.ts';
import { OUT_FILES } from '../../github/render.ts';
import {
  BRAND_FILE,
  claimAnchorMissing,
  claimLink,
  claimPageMissing,
  mismatch,
  moreThanOne,
  notFound,
  nothingToCompare,
  readmeClaimMissing,
  readmeClaimNoLink,
  WHAT,
} from '../copy.ts';
import {
  normalise,
  quote,
  readReadme,
  sameTarget,
  sameUrl,
  siteTarget,
  type ReadmeFacts,
} from '../text.ts';
import type { ItemCheck, ItemProblem, PageFacts, PagesFacts } from '../types.ts';
import { isMissing, need, needPage, pageFile } from './need.ts';

/** BR4.1: the claim's one link on Home, its text and where it leads. */
function homeProblems(claim: Claim, home: PageFacts): string[] {
  const { id, link } = claim;
  const [found, ...more] = home.links.filter((one) => one.marker === `claim-link-${id}`);
  if (found === undefined) {
    return [notFound(claimLink(id))];
  }
  if (more.length > 0) {
    return [moreThanOne(claimLink(id))];
  }
  const problems: string[] = [];
  if (normalise(found.text) !== normalise(link.text)) {
    problems.push(mismatch(claimLink(id, 'link text'), quote(found.text), quote(link.text)));
  }
  if (!sameTarget(found.target, link.href)) {
    problems.push(mismatch(claimLink(id), quote(found.href), quote(link.href)));
  }
  return problems;
}

/** BR4.1: the page and the anchor the claim points to are in the build. */
function targetProblems(claim: Claim, pages: PagesFacts): string[] {
  const target = siteTarget(claim.link.href);
  const page = needPage(pages, target.page);
  if (isMissing(page)) {
    return [claimPageMissing(claim.id, quote(pageFile(target.page)))];
  }
  return target.anchor === null || page.ids.has(target.anchor)
    ? []
    : [claimAnchorMissing(claim.id, quote(claim.link.href))];
}

/** The claim's address on the site, joined as U7 joins it. */
function siteAddress(site: string, href: string): string {
  try {
    return new URL(href, site).href;
  } catch {
    return `${site}${href}`;
  }
}

/** BR4.2: the claim's README line ends with a link to the same target on the site. */
function readmeProblems(claim: Claim, readme: ReadmeFacts, site: string): string[] {
  const { id, label, link } = claim;
  const line = readme.claims.find((one) => one.label === normalise(label));
  if (line === undefined) {
    return [readmeClaimMissing(id)];
  }
  if (line.link === null) {
    return [readmeClaimNoLink(id)];
  }
  const problems: string[] = [];
  if (line.link.text !== normalise(link.text)) {
    problems.push(mismatch(claimLink(id, 'link text'), quote(line.link.text), quote(link.text)));
  }
  const expected = siteAddress(site, link.href);
  if (!sameUrl(line.link.href, expected)) {
    problems.push(mismatch(claimLink(id), quote(line.link.href), quote(expected)));
  }
  return problems;
}

/** Item 3: every claim links to its proof, on Home and in the README (u9 BR4.1 to BR4.3). */
export const claimsItem: ItemCheck = (inputs) => {
  const { claims, profile } = need(inputs.brand).data;
  const pages = need(inputs.pages);
  const readme = readReadme(need(inputs.readme));
  const problems: ItemProblem[] = [];
  if (claims.length === 0) {
    problems.push({ place: BRAND_FILE, message: nothingToCompare(WHAT.claims) });
  }
  const home = needPage(pages, '/');
  if (isMissing(home)) {
    problems.push(home);
  }
  for (const claim of claims) {
    if (!isMissing(home)) {
      for (const message of [...homeProblems(claim, home), ...targetProblems(claim, pages)]) {
        problems.push({ place: home.file, message });
      }
    }
    for (const message of readmeProblems(claim, readme, profile.links.site)) {
      problems.push({ place: OUT_FILES.readme, message });
    }
  }
  return { problems, notes: [] };
};
