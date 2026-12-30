import { describe, expect, it } from 'vitest';
import { GitHubError } from '../../src/lib/github/client.ts';
import {
  exitCodeFor,
  formatError,
  summaryMarkdown,
  type PublishOutcome,
  type PublishReport,
} from '../../src/lib/github/report.ts';

const UNCHANGED = { name: 'unchanged', bio: 'unchanged', website: 'unchanged' } as const;

function makeReport(outcome: PublishOutcome, lines: string[]): PublishReport {
  return { outcome, readme: 'unchanged', fields: UNCHANGED, lines, exitCode: exitCodeFor(outcome) };
}

describe('summaryMarkdown (BR6.5)', () => {
  it('starts with the heading and holds the same lines as the log', () => {
    const lines = [
      'Profile updated: README changed, name unchanged, bio changed, website unchanged',
      'README commit: Update profile from brand@abcdef1',
    ];
    const summary = summaryMarkdown(makeReport('updated', lines));
    expect(summary.startsWith('## GitHub profile publish\n\n')).toBe(true);
    for (const line of lines) {
      expect(summary).toContain(line);
    }
    expect(summary.endsWith('\n')).toBe(true);
  });

  it('holds a refused report with "Nothing changed." and a stopped report', () => {
    const refusedLines = [
      'profile: refusing to publish: 1 problem(s)',
      'profile: brand data profile.nowLine is a draft',
      'Nothing changed.',
    ];
    const refused = summaryMarkdown(makeReport('refused', refusedLines));
    for (const line of refusedLines) {
      expect(refused).toContain(line);
    }
    const stopped = summaryMarkdown(
      makeReport('stopped', [
        'Stopped before any change: PROFILE_TOKEN was refused by GitHub (401): it is wrong or has expired',
      ]),
    );
    expect(stopped).toContain(
      'Stopped before any change: PROFILE\\_TOKEN was refused by GitHub (401): it is wrong or has expired',
    );
  });

  it('shows a GitHub message holding Markdown as literal text', () => {
    const summary = summaryMarkdown(
      makeReport('readme-failed', ['README write: GitHub answered 422 *bold* <b>x</b> [x](y)']),
    );
    expect(summary).toContain('\\*bold\\* \\<b\\>x\\</b\\> \\[x\\](y)');
    expect(summary).not.toContain('<b>');
    expect(summary).not.toContain('[x](y)');
  });
});

describe('formatError (BR6.6)', () => {
  it('names the operation, the status and the message', () => {
    expect(formatError(new GitHubError('README write', 409, 'README.md does not match abc'))).toBe(
      'README write: GitHub answered 409 README.md does not match abc',
    );
  });

  it('uses the no-answer form for status null', () => {
    expect(formatError(new GitHubError('user read', null, 'timed out after 30 s'))).toBe(
      'user read: no answer from GitHub (timed out after 30 s)',
    );
  });

  it('ignores any extra property on the error', () => {
    const error = Object.assign(new GitHubError('user read', 403, 'rate limited'), {
      headers: { authorization: 'Bearer zz-not-a-real-token-for-report-test-0123456789' },
    });
    expect(formatError(error)).toBe('user read: GitHub answered 403 rate limited');
  });
});

describe('exitCodeFor', () => {
  it.each([
    ['nothing-changed', 0],
    ['updated', 0],
    ['refused', 1],
    ['stopped', 1],
    ['readme-failed', 1],
    ['outcome-unknown', 1],
    ['fields-failed', 1],
  ] as const)('gives %s exit %d', (outcome, code) => {
    expect(exitCodeFor(outcome)).toBe(code);
  });
});
