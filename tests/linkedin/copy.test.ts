import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as copy from '../../src/lib/linkedin/copy.ts';

describe('copy: problems (functional-spec "Messages")', () => {
  it('words every problem as the spec does', () => {
    expect(copy.draftProblem('profile.identityLine')).toBe(
      'brand data profile.identityLine is a draft',
    );
    expect(copy.siteAddressProblem('https://example.test/blog')).toBe(
      "brand data profile.links.site must be the site's address only, like https://example.test (found https://example.test/blog)",
    );
    expect(copy.pieceDraftProblem('src/content/guides/loops.md')).toBe(
      'src/content/guides/loops.md is marked featured but is a draft',
    );
    expect(copy.overLimitProblem('Headline', '230', '220', '10')).toBe(
      "Headline is over LinkedIn's limit: 230 / 220 (OVER LIMIT by 10)",
    );
    expect(copy.roleMismatchProblem('Smartly', 'Software Engineer', 'Developer')).toBe(
      'experience Smartly: title "Software Engineer" (profile.currentRole) differs from its role "Developer" on the About page',
    );
    expect(copy.NO_CURRENT_POSITION).toBe(
      'profile.currentRole has no current position: every experience entry has an end date',
    );
  });
});

describe('copy: command lines', () => {
  it('words every command line as the spec does', () => {
    expect(copy.warningLine('x')).toBe('linkedin: warning: x');
    expect(copy.renderDone(19)).toBe('linkedin: wrote out/linkedin.md (19 warning(s))');
    expect(copy.CHECK_STALE).toBe(
      'linkedin: out/linkedin.md is out of date; run bun run linkedin and commit it',
    );
    expect(copy.checkPassed(0)).toBe(
      'linkedin:check: out/linkedin.md is up to date (0 warning(s))',
    );
    expect(copy.loaderFailure('bad')).toBe('linkedin: bad');
    expect(copy.brokenSnapshot('not valid JSON')).toBe(
      'linkedin: out/linkedin-published.json cannot be used: not valid JSON. Restore it from git; nothing was written.',
    );
    expect(copy.refused(2)).toBe('linkedin: refusing to mark published: 2 problem(s)');
    expect(copy.refusedProblemLine('x')).toBe('linkedin: x');
    expect(copy.NOTHING_WRITTEN).toBe('Nothing written.');
    expect(copy.nothingChanged('2027-01-15')).toBe(
      'linkedin: nothing changed since 2027-01-15; snapshot kept',
    );
    expect(copy.marked('2027-01-15', 18)).toBe(
      'linkedin: marked published on 2027-01-15 (18 field(s)); commit out/linkedin-published.json and out/linkedin.md together',
    );
    expect(copy.snapshotWriteFailed('EPERM')).toBe(
      'linkedin: cannot write out/linkedin-published.json (EPERM). Nothing written.',
    );
    expect(copy.checklistWriteFailedAfterSnapshot('EBUSY')).toBe(
      'linkedin: snapshot written, but cannot write out/linkedin.md (EBUSY). Run bun run linkedin before you commit.',
    );
    expect(copy.cannotWriteChecklist('EPERM')).toBe(
      'linkedin: cannot write out/linkedin.md (EPERM)',
    );
    expect(copy.unknownOption('--force')).toBe('linkedin: unknown option --force');
  });
});

describe('copy: broken-snapshot reasons (BR3.3)', () => {
  it('words every reason as the spec does, with the added fields reason', () => {
    expect(copy.cannotRead('EACCES')).toBe('cannot read (EACCES)');
    expect(copy.NOT_JSON).toBe('not valid JSON');
    expect(copy.versionMustBe1(copy.FOUND_NOTHING)).toBe('version must be 1 (found nothing)');
    expect(copy.versionMustBe1('"1"')).toBe('version must be 1 (found "1")');
    expect(copy.MARKED_AT_NOT_DATE).toBe('markedAt must be a date YYYY-MM-DD');
    expect(copy.unknownKey('commit')).toBe('unknown key commit');
    expect(copy.FIELDS_NOT_OBJECT).toBe('fields must be an object of texts');
    expect(copy.fieldNotText('headline')).toBe('fields.headline must be text');
    expect(copy.unknownFieldKey('__proto__')).toBe('unknown field key __proto__');
  });
});

describe('copy: the checklist template (BR7.2, BR6.2)', () => {
  it('gives the three header lines', () => {
    expect(copy.GENERATED_COMMENT).toBe(
      '<!-- Generated from brand data by bun run linkedin. Edits here are overwritten. -->',
    );
    expect(copy.TITLE).toBe('# LinkedIn update');
    expect(copy.headerLine(undefined)).toBe(
      'Built from brand data by bun run linkedin. Last marked published: never',
    );
    expect(copy.headerLine('2027-01-15')).toBe(
      'Built from brand data by bun run linkedin. Last marked published: 2027-01-15',
    );
  });

  it('gives the changes lines and marks', () => {
    expect(copy.changeLine({ section: 'Headline', kind: 'new' })).toBe('- Headline: new');
    expect(
      copy.changeLine({
        section: 'Experience: Smartly',
        kind: 'changed',
        parts: ['title', 'description'],
      }),
    ).toBe('- Experience: Smartly: changed (title, description)');
    expect(copy.removedLine('Bonwal Oy')).toBe(
      '- Experience: Bonwal Oy: removed - delete it on LinkedIn by hand',
    );
    expect(copy.changeMark('new')).toBe(' - new');
    expect(copy.changeMark('changed')).toBe(' - changed');
    expect(copy.changeMark(undefined)).toBe('');
    expect(copy.overLimitMark('10')).toBe(' OVER LIMIT by 10');
  });

  it('gives the four by-hand lines in order', () => {
    expect(copy.MANUAL_ITEMS.map(copy.manualLine)).toEqual([
      '- [ ] Photo',
      '- [ ] Banner',
      '- [ ] GitHub pinned repositories',
      "- [ ] Contact info: email in LinkedIn's own field, never in About",
    ]);
    expect(copy.MANUAL_ITEMS.map((item) => item.key)).toEqual([
      'photo',
      'banner',
      'pinned',
      'contact',
    ]);
  });

  it('leaves no unfilled placeholder in a filled message', () => {
    const filled = [
      copy.draftProblem('p'),
      copy.siteAddressProblem('v'),
      copy.pieceDraftProblem('f'),
      copy.overLimitProblem('w', '1', '2', '3'),
      copy.roleMismatchProblem('o', 'c', 'r'),
      copy.renderDone(1),
      copy.checkPassed(1),
      copy.brokenSnapshot('r'),
      copy.marked('d', 1),
      copy.snapshotWriteFailed('r'),
      copy.checklistWriteFailedAfterSnapshot('r'),
      copy.headerLine(undefined),
      copy.sectionHeading('Headline', '1 / 2', ' - new'),
      copy.experienceFigures('1 / 2', '3 / 4'),
    ];
    for (const message of filled) {
      expect(message).not.toMatch(/</);
    }
  });
});

describe('copy: fixed text lives only in copy.ts and limits.ts (NFR7.7)', () => {
  const phrases = [
    'refusing to mark published',
    'is out of date',
    'What changed since the last publish',
    'Contact info',
    'OVER LIMIT by',
    'Last marked published',
    'cannot be used',
    'delete it on LinkedIn by hand',
  ];
  const files = [
    ...readdirSync('src/lib/linkedin')
      .filter((name) => name !== 'copy.ts')
      .map((name) => `src/lib/linkedin/${name}`),
    ...readdirSync('scripts/linkedin').map((name) => `scripts/linkedin/${name}`),
  ];

  it('finds the U8 files to scan', () => {
    expect(files.length).toBeGreaterThanOrEqual(10);
  });

  it.each(phrases)('keeps "%s" out of every other U8 file', (phrase) => {
    for (const file of files) {
      expect(readFileSync(file, 'utf8'), file).not.toContain(phrase);
    }
  });
});
