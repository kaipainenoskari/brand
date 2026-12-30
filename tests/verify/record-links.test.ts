import { describe, expect, it, vi } from 'vitest';
import { recordLinkProblems, recordLinksAcross } from '../../scripts/verify/record-links.ts';
import { context, doc, FIXTURE_COMMIT, variant } from './helpers.ts';

const BASE = 'https://github.com/kaipainenoskari/brand';
const FOLDER = `${BASE}/tree/${FIXTURE_COMMIT}/tests/fixtures/record`;
const withLink = (href: string) =>
  variant('index.html', '<h2>The proof</h2>', `<h2>The proof</h2><a href="${href}">r</a>`);

describe('recordLinkProblems', () => {
  it('passes links to an existing folder and file, and the export commit', () => {
    const page = withLink(`${BASE}/blob/${FIXTURE_COMMIT}/tests/fixtures/record/aidlc-state.md`);
    expect(recordLinkProblems(page, { ...context, exportCommit: FIXTURE_COMMIT })).toEqual({
      problems: [],
      untracked: [],
    });
  });

  it('fails a missing path, a tree link to a file and a path with ..', () => {
    const problems = [
      `${BASE}/blob/${FIXTURE_COMMIT}/tests/fixtures/record/nope.md`,
      `${BASE}/tree/${FIXTURE_COMMIT}/tests/fixtures/record/aidlc-state.md`,
      `${BASE}/blob/${FIXTURE_COMMIT}/tests/../package.json`,
    ].flatMap((href) => recordLinkProblems(withLink(href), context).problems);
    expect(problems.map((problem) => problem.check)).toEqual([
      'record-link',
      'record-link',
      'record-link',
    ]);
    expect(problems[0]?.message).toMatch(/nope\.md, which does not exist in the repo$/);
  });

  it('fails a repository link that is neither a record nor a commit link', () => {
    const { problems } = recordLinkProblems(withLink(`${BASE}/issues`), context);
    expect(problems[0]?.message).toMatch(/does not start with/);
  });

  it('fails a commit link that is not the export commit, and skips the check without one', () => {
    const page = withLink(`${BASE}/commit/${'f'.repeat(40)}`);
    expect(
      recordLinkProblems(page, { ...context, exportCommit: FIXTURE_COMMIT }).problems.map(
        (p) => p.check,
      ),
    ).toEqual(['commit-link']);
    expect(recordLinkProblems(doc('index.html'), context).problems).toEqual([]);
  });
});

describe('recordLinksAcross: the tracked rule', () => {
  it('fails untracked paths in CI', () => {
    const notify = vi.fn();
    const problems = recordLinksAcross([doc('index.html')], {
      ...context,
      tracked: ['README.md'],
      ci: true,
      notify,
    });
    expect(problems).toEqual([
      {
        page: '/',
        check: 'record-link',
        message: 'record links point at paths git does not track: tests/fixtures/record',
      },
    ]);
    expect(notify).not.toHaveBeenCalled();
  });

  it('warns and passes for untracked paths locally', () => {
    const notify = vi.fn();
    expect(
      recordLinksAcross([doc('index.html')], { ...context, tracked: [], ci: false, notify }),
    ).toEqual([]);
    expect(notify).toHaveBeenCalledWith(
      expect.stringMatching(
        /^verify:built: warning: \/: record links point at paths git does not track/,
      ),
    );
  });

  it('gives one notice without .git and checks only the working tree', () => {
    const notify = vi.fn();
    expect(
      recordLinksAcross([doc('index.html'), doc('record/index.html')], {
        ...context,
        tracked: null,
        notify,
      }),
    ).toEqual([]);
    expect(notify).toHaveBeenCalledTimes(1);
    expect(FOLDER).toContain('tests/fixtures/record');
  });
});
