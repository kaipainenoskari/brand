import { describe, expect, it } from 'vitest';
import * as copy from '../../src/lib/github/copy.ts';
import { TERMS_PATH } from '../../src/lib/writing/paths.ts';
import { loadTerms } from '../../src/lib/writing/terms.ts';

const STOP = 'Stopped before any change: ';

/** Every message of the functional spec's table, filled with sample values, and its exact text. */
const MESSAGES: [string, string][] = [
  [copy.draftProblem('profile.nowLine'), 'brand data profile.nowLine is a draft'],
  [
    copy.siteAddressProblem('https://example.test/blog'),
    "brand data profile.links.site must be the site's address only, like https://example.test (found https://example.test/blog)",
  ],
  [
    copy.missingGuideProblem('#agent-graph'),
    "no guide has workAnchor '#agent-graph', so the README has no agent graphs line",
  ],
  [
    copy.missingGuideProblem('#loop'),
    "no guide has workAnchor '#loop', so the README has no loops line",
  ],
  [copy.pieceDraftProblem('src/content/guides/loops.md'), 'src/content/guides/loops.md is a draft'],
  [copy.problemLine('x is a draft'), 'profile: x is a draft'],
  [
    copy.renderDone(13),
    'profile: wrote out/github/README.md and out/github/fields.json (13 warning(s))',
  ],
  [
    copy.staleFile('README.md'),
    'profile: out/github/README.md is out of date; run bun run profile and commit it',
  ],
  [copy.checkPassed(0), 'profile:check: out/github is up to date (0 warning(s))'],
  [copy.loaderFailure('Cannot read brand data file x'), 'profile: Cannot read brand data file x'],
  [copy.refused(2), 'profile: refusing to publish: 2 problem(s)'],
  [copy.NOTHING_CHANGED_LINE, 'Nothing changed.'],
  [
    copy.notInActions(),
    `${STOP}publish runs only in the profile workflow on GitHub Actions; use bun run profile to preview`,
  ],
  [copy.notMain('refs/heads/x'), `${STOP}publish runs only on main (this run is on refs/heads/x)`],
  [
    copy.noToken('kaipainenoskari/brand'),
    `${STOP}PROFILE_TOKEN is not set. Add it as a secret of the 'profile' environment in kaipainenoskari/brand's settings`,
  ],
  [
    copy.tokenRefused(),
    `${STOP}PROFILE_TOKEN was refused by GitHub (401): it is wrong or has expired`,
  ],
  [
    copy.wrongAccount('someone-else', 'some-one'),
    `${STOP}PROFILE_TOKEN belongs to someone-else, not some-one`,
  ],
  [
    copy.repoUnreadable('some-one/some-one'),
    `${STOP}PROFILE_TOKEN cannot read some-one/some-one: give it access to that repository with Contents set to Read and write`,
  ],
  [
    copy.pushDenied('some-one/some-one'),
    `${STOP}PROFILE_TOKEN cannot push to some-one/some-one: set its Contents permission to Read and write`,
  ],
  [
    copy.profileDenied(),
    `${STOP}PROFILE_TOKEN cannot update the profile: set its account permission Profile to Read and write`,
  ],
  [copy.probeChanged(), `${STOP}the profile probe changed a value; check the profile by hand`],
  [copy.githubDown('503'), `${STOP}GitHub did not answer (503); run the workflow again`],
  [
    copy.commitUnknown(),
    `${STOP}the build commit is unknown: neither VERCEL_GIT_COMMIT_SHA, GITHUB_SHA nor git rev-parse HEAD gave a commit`,
  ],
  [
    copy.fieldsOutcomeUnknown(
      'profile update: no answer from GitHub (timed out after 30 s)',
      'some-one',
      'unchanged',
    ),
    'Outcome unknown: profile update failed: profile update: no answer from GitHub (timed out after 30 s), and GitHub did not confirm the fields. Check the name, bio and website of some-one by hand, then run the workflow again. README unchanged.',
  ],
  [
    copy.nothingChanged(),
    'Nothing changed: README unchanged, name unchanged, bio unchanged, website unchanged',
  ],
  [
    copy.updated({ readme: 'changed', name: 'unchanged', bio: 'changed', website: 'unchanged' }),
    'Profile updated: README changed, name unchanged, bio changed, website unchanged',
  ],
  [copy.commitLine('abcdef1'), 'README commit: Update profile from brand@abcdef1'],
  [
    copy.readmeFailed('README write: GitHub answered 409 conflict'),
    'Nothing changed: README update failed: README write: GitHub answered 409 conflict. Fields not tried.',
  ],
  [
    copy.outcomeUnknown('README write: GitHub answered 500 boom', 'some-one/some-one'),
    'Outcome unknown: README update failed: README write: GitHub answered 500 boom, and GitHub did not confirm the file. Check README.md in some-one/some-one by hand, then run the workflow again. Fields not tried.',
  ],
  [
    copy.fieldsFailedReadmeChanged('bio: GitHub stored a different bio'),
    'README updated, fields not updated: bio: GitHub stored a different bio. Run the workflow again to finish.',
  ],
  [
    copy.fieldsFailedReadmeUnchanged('profile update: GitHub answered 422 bad'),
    'Nothing changed: README unchanged, fields not updated: profile update: GitHub answered 422 bad',
  ],
  [copy.storedDiffers('bio'), 'bio: GitHub stored a different bio'],
  [
    copy.errorLine('README write', 409, 'README.md does not match abc'),
    'README write: GitHub answered 409 README.md does not match abc',
  ],
  [
    copy.noAnswerLine('user read', 'timed out after 30 s'),
    'user read: no answer from GitHub (timed out after 30 s)',
  ],
  [copy.unknownOption('--force'), 'profile: unknown option --force'],
  [
    copy.cannotWrite('out/github/README.md', 'EACCES'),
    'profile: cannot write out/github/README.md: EACCES',
  ],
  [copy.cannotWriteSummary('ENOSPC'), 'profile: cannot write the summary page: ENOSPC'],
  [copy.unexpectedError('TypeError'), 'profile: unexpected error (TypeError)'],
];

describe('copy: messages (functional-spec "Messages")', () => {
  it('gives every message of the table word for word', () => {
    for (const [actual, expected] of MESSAGES) {
      expect(actual).toBe(expected);
    }
  });

  it('leaves no unfilled < placeholder in any filled message', () => {
    for (const [actual] of MESSAGES) {
      expect(actual).not.toMatch(/<[a-z]/i);
    }
  });

  it('builds the commit message exactly', () => {
    expect(copy.commitMessage('abcdef1')).toBe('Update profile from brand@abcdef1');
  });

  it('uses the "no answer" form when the status is null', () => {
    expect(copy.errorLine('push check', null, 'network error')).toBe(
      'push check: no answer from GitHub (network error)',
    );
  });

  it('names the eight operations in run order', () => {
    expect(copy.OPERATIONS).toEqual([
      'user read',
      'repository read',
      'push check',
      'profile probe',
      'README read',
      'README write',
      'README re-read',
      'profile update',
    ]);
  });
});

describe('copy: README text (BR1.2, NFR7.6)', () => {
  it('has the fixed comment and the Home headings', () => {
    expect(copy.README_COMMENT).toBe(
      '<!-- Generated from brand data by bun run profile in kaipainenoskari/brand. Edits here are overwritten. -->',
    );
    expect(Object.values(copy.HEADINGS)).toEqual([
      'The method',
      'The proof',
      'Now',
      'Latest guides and notes',
      'Contact',
    ]);
    expect(copy.NO_PIECES).toBe('No guides or notes yet.');
    expect(copy.SUMMARY_HEADING).toBe('GitHub profile publish');
  });

  it('uses no AI-DLC term in the headings and the comment', async () => {
    const terms = await loadTerms(TERMS_PATH);
    expect(terms.length).toBeGreaterThan(0);
    const texts = [copy.README_COMMENT, copy.NO_PIECES, ...Object.values(copy.HEADINGS)];
    for (const text of texts) {
      for (const term of terms) {
        expect(text.includes(term), `${term} in ${text}`).toBe(false);
      }
    }
  });
});
