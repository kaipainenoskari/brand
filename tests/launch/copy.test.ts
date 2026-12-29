import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONTACT_LABELS, HEADINGS } from '../../src/lib/github/copy.ts';
import * as copy from '../../src/lib/launch/copy.ts';

// Every fixed word launch prints, and that they live in one file (NFR2.11, NFR7.9).

describe('the messages, word for word (functional-spec "Messages")', () => {
  it.each([
    [
      copy.CHECK_FAILED,
      'Launch check stopped: bun run check failed. Fix it and run bun run launch again.',
    ],
    [copy.INTERRUPTED, 'Launch check interrupted'],
    [copy.noOptions('--x'), "Launch check takes no options: '--x'"],
    [copy.launchFailed('why'), 'Launch check failed: why'],
    [copy.couldNotCheck('why'), 'could not check: why'],
    [copy.PAGE_MISSING, 'page not built or not readable'],
    [copy.nothingToCompare('claims'), 'nothing to compare: no claims'],
    [copy.sectionsNotListed('why'), 'LinkedIn sections could not be listed: why'],
    [copy.notFound(copy.WHAT.identityLine), 'identity line not found'],
    [copy.NO_CURRENT_POSITION, 'no current position: every experience entry has an end date'],
    [copy.mismatch('name', 'A', 'B'), "name is 'A', expected 'B'"],
    [copy.rowMissing('experience x'), 'experience x is missing'],
    [copy.rowUnknown('education x'), 'education x is not in brand data'],
    [copy.rowOutOfOrder('experience x'), 'experience x is out of order'],
    [
      copy.rowMismatch('experience bonwal-oy', 'dates', 'a', 'b'),
      "experience bonwal-oy: dates are 'a', expected 'b'",
    ],
    [copy.rowMismatch('education x', 'title', 'a', 'b'), "education x: title is 'a', expected 'b'"],
    [copy.readmeClaimNoLink('trust'), 'README claim trust has no link'],
    [
      copy.draftLink(copy.LINK.linkedin, 'profile.links.linkedin'),
      'LinkedIn link is a draft (profile.links.linkedin)',
    ],
    [copy.noContactLink('site'), 'no site link in Contact'],
    [copy.SHOWN_NOT_FRESH, "shown numbers not from this run's build"],
    [copy.termInGeneral(7, 'Bolt'), "line 7: AI-DLC term 'Bolt' in the general part"],
    [copy.notFound(copy.WHAT.inThisBuild), '"In this build" heading not found'],
    [copy.draftAt('profile.name'), 'draft at profile.name'],
    [copy.PHOTO_MISSING, 'photo missing'],
    [copy.PIECE_DRAFT, 'draft: true'],
    [copy.NO_SOURCES, 'no sources'],
    [copy.guidesPublished(1), '1 guides published; launch needs 2'],
    [copy.notesPublished(1), '1 notes published; launch needs 2'],
    [copy.EXPORT_STALE, 'receipts: export is stale; run bun run receipts, then commit'],
    [copy.AUDIT_MISSING, "receipts: audit log not found; the export can't be checked"],
    [copy.summary(7, 21), 'Launch check: 7 of 8 automatic items pass; 21 by-hand items to confirm'],
    [copy.READY, '. Ready once the by-hand items are done.'],
    [copy.README_NO_ENTRIES, 'README: not in the README, by design (it mirrors Home)'],
    [copy.WORKED_STEPS_NOTE, 'worked steps: proved by bun run check'],
  ])('%s', (text, expected) => {
    expect(text).toBe(expected);
  });

  it('has the four LinkedIn lines of items 1 to 4', () => {
    expect([
      copy.identityByHand('Software Engineer'),
      copy.ENTRIES_BY_HAND,
      copy.CLAIMS_BY_HAND,
      copy.linksByHand('https://example.test/', 'https://github.com/example-person'),
    ]).toEqual([
      "Confirm on LinkedIn: the headline is the identity line, and the current position's title is 'Software Engineer'",
      'Confirm on LinkedIn: each experience section matches out/linkedin.md, and education matches the About page',
      'Confirm on LinkedIn: About makes no claim the site does not back, and Featured links to the site',
      "Confirm on LinkedIn: contact info lists the site 'https://example.test/' and GitHub 'https://github.com/example-person'",
    ]);
  });

  it('has the eight item names', () => {
    expect(copy.ITEM_NAMES).toEqual([
      'Identity line and current role match',
      'Experience and education entries match',
      'Every claim links to its proof',
      'Site, GitHub profile and LinkedIn link to each other',
      'No untraceable number, enough receipts',
      'Guides and Work link both ways; guides stand alone',
      'Nothing left in draft',
      'Receipts are current',
    ]);
  });

  it("reads the README by U7's own headings and labels", () => {
    expect(copy.README_HEADINGS).toEqual({
      proof: HEADINGS.proof,
      now: HEADINGS.now,
      contact: HEADINGS.contact,
    });
    expect(copy.README_LABELS).toEqual(CONTACT_LABELS);
  });
});

describe('the layout is plain ASCII (NFR2.11)', () => {
  it('in every status word, tick box, indent and heading', () => {
    const parts = [
      ...Object.values(copy.STATUS),
      copy.BOX,
      ...Object.values(copy.INDENT),
      copy.REPORT_HEADING,
      copy.BY_HAND_HEADING,
      copy.NOTE_LABEL,
      ...Object.values(copy.GROUP_TITLES),
      ...copy.ITEM_NAMES,
    ];
    expect(parts.filter((part) => !/^[ -~]+$/.test(part))).toEqual([]);
  });
});

/** Stands for every argument, so what is left around it is the fixed part. */
const MARK = '\u0001';
const LONG_ENOUGH = 12;

/** Every text of 12 characters or more in a `copy.ts` export, functions included. */
function fixedTexts(value: unknown): string[] {
  if (typeof value === 'string') {
    return value.split(MARK).filter((part) => part.trim().length >= LONG_ENOUGH);
  }
  if (typeof value === 'function') {
    const call = value as (...args: unknown[]) => unknown;
    try {
      return fixedTexts(call(...Array.from({ length: call.length + 1 }, () => MARK)));
    } catch {
      return fixedTexts(call([MARK]));
    }
  }
  return typeof value === 'object' && value !== null
    ? Object.values(value).flatMap(fixedTexts)
    : [];
}

/** The fixed texts that a source holds outside its comments. */
function heldIn(source: string, texts: readonly string[]): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  return texts.filter((text) => code.includes(text));
}

describe('fixed text is only in copy.ts (NFR7.9)', () => {
  const texts = fixedTexts({ ...copy });
  const files = ['src/lib/launch', 'scripts/launch'].flatMap((folder) =>
    (readdirSync(folder, { recursive: true }) as string[])
      .filter((name) => name.endsWith('.ts'))
      .map((name) => `${folder}/${name.replace(/\\/g, '/')}`)
      .filter((file) => file !== 'src/lib/launch/copy.ts'),
  );

  it('finds the texts, those inside functions too', () => {
    expect(texts).toContain('Launch check interrupted');
    expect(texts).toContain('could not check: ');
    expect(texts).toContain('Delete leftover temporary files: ');
    expect(texts.length).toBeGreaterThan(50);
  });

  it('is in no other launch file', () => {
    expect(files).toEqual(
      expect.arrayContaining([
        'src/lib/launch/items/claims.ts',
        'src/lib/launch/text.ts',
        'scripts/launch/run.ts',
      ]),
    );
    const held = files.flatMap((file) =>
      heldIn(readFileSync(file, 'utf8'), texts).map((text) => `${file}: ${text}`),
    );
    expect(held).toEqual([]);
  });

  it('is reported when another file holds it', () => {
    expect(heldIn("out.log('Launch check interrupted');", texts)).toContain(
      'Launch check interrupted',
    );
    expect(heldIn('out.log(`could not check: ${why}`);', texts)).toEqual(['could not check: ']);
    expect(heldIn('// Launch check interrupted', texts)).toEqual([]);
  });
});
