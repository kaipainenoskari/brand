import type { LoadedBrandData } from '../brand/load.ts';
import { DRAFT_PREFIX } from '../brand/schema.ts';
import type { LoadedWriting } from '../writing/load.ts';
import { pieceHref } from '../writing/paths.ts';
import { METHOD_TITLES } from '../writing/schema.ts';
import { CONTACT_LABELS, HEADINGS, NO_PIECES, README_COMMENT, SEPARATOR } from './copy.ts';
import { escapeLineStart, escapeText, linkOrText, oneLine, siteBase } from './markdown.ts';
import { selectPieces } from './pieces.ts';

/**
 * The GitHub profile README (u7 BR1.1 to BR1.12). A pure render of brand data
 * and the writing: it reads no file, clock, environment variable or receipts
 * export, so equal inputs always give equal bytes.
 */

/** A value inside a line: one line, every Markdown character escaped (BR1.10). */
function inline(value: string): string {
  return escapeText(oneLine(value));
}

/** A value that starts a line: also kept from becoming a heading, list or quote. */
function paragraph(value: string): string {
  return escapeLineStart(inline(value));
}

/** Builds the README text: blocks in BR1.2's order, one blank line apart, LF, one trailing LF. */
export function renderReadme(brand: LoadedBrandData, writing: LoadedWriting): string {
  const profile = brand.data.profile;
  const base = siteBase(profile.links.site);
  const onSite = (path: string): string | undefined =>
    base.kind === 'origin' ? `${base.origin}${path}` : undefined;
  const pieces = selectPieces(writing);

  const method = pieces.method.flatMap(({ anchor, guide }) => {
    if (guide === undefined) {
      return [];
    }
    const link = linkOrText(inline(guide.title), onSite(pieceHref(guide.slug)));
    return [`- **${inline(METHOD_TITLES[anchor])}**: ${link}${SEPARATOR}${inline(guide.gist)}`];
  });

  const proof = brand.data.claims.map((claim) => {
    const link = linkOrText(inline(claim.link.text), onSite(claim.link.href));
    return `- **${inline(claim.label)}**: ${inline(claim.statement)} ${link}`;
  });

  const latest =
    pieces.latest.length === 0
      ? [NO_PIECES]
      : pieces.latest.map((piece) => {
          const link = linkOrText(inline(piece.title), onSite(pieceHref(piece.slug)));
          return `- ${link}: ${inline(piece.gist)}`;
        });

  const linkedin = profile.links.linkedin.startsWith(DRAFT_PREFIX)
    ? undefined
    : profile.links.linkedin;
  const contact = [
    inline(brand.displayEmail),
    linkOrText(CONTACT_LABELS.linkedin, linkedin),
    linkOrText(CONTACT_LABELS.site, base.kind === 'origin' ? base.origin : undefined),
  ].join(SEPARATOR);

  const blocks: string[][] = [
    [README_COMMENT],
    [`# ${inline(profile.name)}`],
    [paragraph(profile.identityLine)],
    [`## ${HEADINGS.method}`],
    method,
    [`## ${HEADINGS.proof}`],
    proof,
    [`## ${HEADINGS.now}`],
    [paragraph(profile.currentRole)],
    [paragraph(profile.nowLine)],
    [`## ${HEADINGS.latest}`],
    latest,
    [`## ${HEADINGS.contact}`],
    [contact],
  ];
  return `${blocks
    .filter((block) => block.length > 0)
    .map((block) => block.join('\n'))
    .join('\n\n')}\n`;
}
