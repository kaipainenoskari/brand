import { existsSync, readFileSync, statSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  isTracked,
  normaliseForEmail,
  trackedFiles,
  verifyBuilt,
  verifyHtml,
  verifyPage,
  type VerifyContext,
} from '../scripts/verify-built.ts';

const context: VerifyContext = {
  identityLine: 'Builds things & ships them.',
  plainEmail: 'test.person@example.com',
  fileExists: (repoPath) => existsSync(repoPath) && statSync(repoPath).isFile(),
  dirExists: (repoPath) => existsSync(repoPath) && statSync(repoPath).isDirectory(),
};

const STAGE_FILE = 'tests/fixtures/records/stage-progress.md';
const RECORD_FOLDER = 'tests/fixtures/record';

describe('record links: folders and the tracked set (R-22; C-06.1)', () => {
  const treeLink = (path: string) =>
    `<a href="https://github.com/kaipainenoskari/brand/tree/${'0'.repeat(40)}/${path}" data-testid="receipt-link">7 decisions</a>`;

  it('passes a tree link to an existing folder', () => {
    expect(verifyHtml(html('pass.html'), cleanFiles, context)).toEqual([]);
  });

  it('fails a tree link to a missing folder, and a tree link to a file', () => {
    const problems = verifyHtml(
      passWith(treeLink('tests/fixtures/no-such-folder') + treeLink(STAGE_FILE)),
      cleanFiles,
      context,
    );
    expect(problems).toHaveLength(2);
    expect(problems[0]).toMatch(
      /points at tests\/fixtures\/no-such-folder, which does not exist in the repo$/,
    );
    expect(problems[1]).toMatch(/stage-progress\.md, which does not exist in the repo$/);
  });

  it('fails untracked record links in CI', () => {
    const notify = vi.fn();
    const problems = verifyHtml(html('pass.html'), cleanFiles, {
      ...context,
      tracked: [STAGE_FILE],
      ci: true,
      notify,
    });
    expect(problems).toEqual([`Receipt links point at paths git does not track: ${RECORD_FOLDER}`]);
    expect(notify).not.toHaveBeenCalled();
  });

  it('warns once, and passes, for untracked links on this machine', () => {
    const notify = vi.fn();
    expect(
      verifyHtml(html('pass.html'), cleanFiles, { ...context, tracked: [], ci: false, notify }),
    ).toEqual([]);
    expect(notify).toHaveBeenCalledOnce();
    expect(notify.mock.calls[0]?.[0]).toMatch(
      /^verify:built: warning: Receipt links point at paths git does not track: tests\/fixtures\/records\/stage-progress\.md, tests\/fixtures\/record /,
    );
  });

  it('passes tracked links: a file by name and a folder by a file under it', () => {
    const notify = vi.fn();
    const tracked = [STAGE_FILE, `${RECORD_FOLDER}/aidlc-state.md`];
    expect(
      verifyHtml(html('pass.html'), cleanFiles, { ...context, tracked, ci: true, notify }),
    ).toEqual([]);
    expect(isTracked(tracked, RECORD_FOLDER, true)).toBe(true);
    expect(isTracked(tracked, 'tests/fixtures/rec', true)).toBe(false);
    expect(notify).not.toHaveBeenCalled();
  });

  it('falls back to existence with one notice when git ls-files fails', () => {
    const notify = vi.fn();
    expect(
      verifyHtml(html('pass.html'), cleanFiles, { ...context, tracked: null, ci: true, notify }),
    ).toEqual([]);
    expect(notify).toHaveBeenCalledOnce();
    expect(notify.mock.calls[0]?.[0]).toMatch(/git ls-files failed/);
  });

  it('reads the tracked list from git output, or null when git fails', () => {
    expect(trackedFiles(() => 'a.md\0b/c.md\0')).toEqual(['a.md', 'b/c.md']);
    expect(
      trackedFiles(() => {
        throw new Error('not a git repository');
      }),
    ).toBeNull();
  });
});
const html = (name: string) => readFileSync(`tests/fixtures/html/${name}`, 'utf8');
const cleanFiles = ['index.html', '_astro/index.css'];

/** The passing page with `extra` added at the end of <main>. */
const passWith = (extra: string) => html('pass.html').replace('</main>', `${extra}</main>`);

describe('verifyHtml', () => {
  it('passes a page with one correct h1, no script or inline style, and a valid receipt link', () => {
    expect(verifyHtml(html('pass.html'), cleanFiles, context)).toEqual([]);
  });

  it('fails on a script tag', () => {
    expect(verifyHtml(html('script.html'), cleanFiles, context)).toEqual([
      'The page contains a <script> tag',
    ]);
  });

  it('fails on a .js file in dist/ outside _astro/', () => {
    expect(verifyHtml(html('pass.html'), [...cleanFiles, 'page.abc123.js'], context)).toEqual([
      'dist/ contains JavaScript files: page.abc123.js',
    ]);
    expect(
      verifyHtml(html('pass.html'), [...cleanFiles, '_astro/page.abc123.js'], context),
    ).toEqual([]);
  });

  it('fails on a <style> element and a style= attribute', () => {
    expect(verifyHtml(html('inline-style.html'), cleanFiles, context)).toEqual([
      'The page contains a <style> element',
      'The page contains a style= attribute',
    ]);
  });

  it('fails on two h1 elements', () => {
    expect(verifyHtml(html('two-h1.html'), cleanFiles, context)).toEqual([
      'The page has 2 <h1> elements; expected exactly 1',
    ]);
  });

  it('fails when the h1 is not the identity line', () => {
    const problems = verifyHtml(html('wrong-h1.html'), cleanFiles, context);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^The <h1> is "Welcome to my site"; expected the identity line/);
  });

  it('fails on a link outside the GitHub blob URL and on a link to a missing file', () => {
    const problems = verifyHtml(html('bad-link.html'), cleanFiles, context);
    expect(problems).toHaveLength(2);
    expect(problems[0]).toMatch(
      /does not start with https:\/\/github\.com\/kaipainenoskari\/brand\/blob\//,
    );
    expect(problems[1]).toMatch(/no-such-record\.md, which does not exist in the repo$/);
  });

  it('fails on the plain email on the homepage', () => {
    expect(verifyHtml(passWith('<p>test.person@example.com</p>'), cleanFiles, context)).toEqual([
      'The page contains the email address in its plain form',
    ]);
  });
});

describe('verifyPage: email checks on every page', () => {
  const plainProblem = 'The page contains the email address in its plain form';

  it('passes the parenthesis form', () => {
    expect(verifyPage(passWith('<p>test.person(at)example.com</p>'), context)).toEqual([]);
  });

  it('fails on the plain email', () => {
    expect(verifyPage('<p>Write to test.person@example.com</p>', context)).toEqual([plainProblem]);
  });

  it.each([
    'test.person&#64;example.com',
    'test.person&#x40;example.com',
    'test.person&#X40;example.com',
    'test.person&commat;example.com',
    '&#116;est.person&#64;example.com',
    'test.person%40example.com',
  ])('fails on the entity-encoded email %s', (encoded) => {
    expect(verifyPage(`<p>${encoded}</p>`, context)).toEqual([plainProblem]);
  });

  it('fails on an upper-case email', () => {
    expect(verifyPage('<p>TEST.Person@Example.COM</p>', context)).toEqual([plainProblem]);
  });

  it('fails on a mailto: link in any case, even to another address', () => {
    expect(verifyPage('<a href="MailTo:someone@example.org">Mail</a>', context)).toEqual([
      'The page contains a mailto: link',
    ]);
  });

  it('fails when no plain email is given to check against', () => {
    expect(verifyPage('<p>x</p>', { ...context, plainEmail: ' ' })).toEqual([
      'No plain email address was given to check against',
    ]);
  });

  it('ignores out-of-range numeric entities', () => {
    expect(normaliseForEmail('a&#x110000;b&#9999999;C')).toBe('abc');
  });
});

describe('verifyBuilt over every page in dist/', () => {
  let dir: string | undefined;

  async function makeDist(pages: Record<string, string>): Promise<string> {
    await mkdir('tests/.tmp', { recursive: true });
    dir = relative(process.cwd(), await mkdtemp(join('tests/.tmp', 'dist-')));
    for (const [page, content] of Object.entries(pages)) {
      const path = join(dir, page);
      await mkdir(join(path, '..'), { recursive: true });
      await writeFile(path, content, 'utf8');
    }
    return dir;
  }

  afterEach(async () => {
    if (dir !== undefined) {
      await rm(dir, { recursive: true, force: true });
      dir = undefined;
    }
  });

  it('passes clean pages', async () => {
    const dist = await makeDist({
      'index.html': html('pass.html'),
      'about/index.html':
        '<html><body><h1>About</h1><p>test.person(at)example.com</p></body></html>',
    });
    expect(await verifyBuilt(dist, context)).toEqual([]);
  });

  it('fails on a script on a second page, naming that page', async () => {
    const dist = await makeDist({
      'index.html': html('pass.html'),
      'about/index.html': '<html><body><script>alert(1)</script></body></html>',
    });
    expect(await verifyBuilt(dist, context)).toEqual([
      'about/index.html: The page contains a <script> tag',
    ]);
  });

  it('fails on the plain email and a mailto: on a second page', async () => {
    const dist = await makeDist({
      'index.html': html('pass.html'),
      'contact.html': '<a href="mailto:test.person@example.com">test.person@example.com</a>',
    });
    expect(await verifyBuilt(dist, context)).toEqual([
      'contact.html: The page contains the email address in its plain form',
      'contact.html: The page contains a mailto: link',
    ]);
  });

  it('stops when dist/ has no homepage', async () => {
    const dist = await makeDist({ 'about.html': '<p>x</p>' });
    await expect(verifyBuilt(dist, context)).rejects.toThrow(
      /index\.html; run `bun run build` first/,
    );
  });
});
