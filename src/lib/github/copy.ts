/**
 * Every fixed word the GitHub profile Unit prints or writes (u7 functional-spec
 * "Messages"; NFR7.6). Nothing else in `src/lib/github/` holds message text,
 * and this is the only file there that names PROFILE_TOKEN. On the U9
 * pre-launch content review list.
 */

/** Line 1 of the README (BR1.2). */
export const README_COMMENT =
  '<!-- Generated from brand data by bun run profile in kaipainenoskari/brand. Edits here are overwritten. -->';

/** The README headings: Home's headings, so U9 can compare them (BR1.2). */
export const HEADINGS = {
  method: 'The method',
  proof: 'The proof',
  now: 'Now',
  latest: 'Latest guides and notes',
  contact: 'Contact',
} as const;

/** The latest block when there is no guide or note (BR1.6). */
export const NO_PIECES = 'No guides or notes yet.';

/** The link labels of the Contact line (BR1.7). */
export const CONTACT_LABELS = { linkedin: 'LinkedIn', site: 'Site' } as const;

/** The separator between parts of a line. */
export const SEPARATOR = ' · ';

/** The eight GitHub operations, as error lines name them (BR6.6). */
export const OPERATIONS = [
  'user read',
  'repository read',
  'push check',
  'profile probe',
  'README read',
  'README write',
  'README re-read',
  'profile update',
] as const;

/** The heading of the run's summary page section (BR6.5). */
export const SUMMARY_HEADING = 'GitHub profile publish';

const PREFIX = 'profile: ';
const STOP = 'Stopped before any change: ';

// Problems (BR3.1).
export function draftProblem(path: string): string {
  return `brand data ${path} is a draft`;
}
export function siteAddressProblem(value: string): string {
  return `brand data profile.links.site must be the site's address only, like https://example.test (found ${value})`;
}
export function missingGuideProblem(anchor: '#agent-graph' | '#loop'): string {
  const line = anchor === '#agent-graph' ? 'agent graphs' : 'loops';
  return `no guide has workAnchor '${anchor}', so the README has no ${line} line`;
}
export function pieceDraftProblem(file: string): string {
  return `${file} is a draft`;
}
/** A problem printed as a warning (BR3.2) or under a refusal (BR3.3). */
export function problemLine(message: string): string {
  return `${PREFIX}${message}`;
}

// Render and check (W2, W3).
export function renderDone(n: number): string {
  return `${PREFIX}wrote out/github/README.md and out/github/fields.json (${n} warning(s))`;
}
export function staleFile(file: string): string {
  return `${PREFIX}out/github/${file} is out of date; run bun run profile and commit it`;
}
export function checkPassed(n: number): string {
  return `profile:check: out/github is up to date (${n} warning(s))`;
}
export function loaderFailure(message: string): string {
  return `${PREFIX}${message}`;
}

// Refusal and preflight stops (BR3.3, BR4).
export function refused(n: number): string {
  return `${PREFIX}refusing to publish: ${n} problem(s)`;
}
export const NOTHING_CHANGED_LINE = 'Nothing changed.';
export function stopped(message: string): string {
  return `${STOP}${message}`;
}
export function notInActions(): string {
  return stopped(
    'publish runs only in the profile workflow on GitHub Actions; use bun run profile to preview',
  );
}
export function notMain(ref: string): string {
  return stopped(`publish runs only on main (this run is on ${ref})`);
}
export function noToken(repository: string): string {
  return stopped(
    `PROFILE_TOKEN is not set. Add it as a secret of the 'profile' environment in ${repository}'s settings`,
  );
}
export function tokenRefused(): string {
  return stopped('PROFILE_TOKEN was refused by GitHub (401): it is wrong or has expired');
}
export function wrongAccount(login: string, handle: string): string {
  return stopped(`PROFILE_TOKEN belongs to ${login}, not ${handle}`);
}
export function repoUnreadable(repo: string): string {
  return stopped(
    `PROFILE_TOKEN cannot read ${repo}: give it access to that repository with Contents set to Read and write`,
  );
}
export function pushDenied(repo: string): string {
  return stopped(
    `PROFILE_TOKEN cannot push to ${repo}: set its Contents permission to Read and write`,
  );
}
export function profileDenied(): string {
  return stopped(
    'PROFILE_TOKEN cannot update the profile: set its account permission Profile to Read and write',
  );
}
export function probeChanged(): string {
  return stopped('the profile probe changed a value; check the profile by hand');
}
export function githubDown(detail: string): string {
  return stopped(`GitHub did not answer (${detail}); run the workflow again`);
}
export function commitUnknown(): string {
  return stopped(
    'the build commit is unknown: neither VERCEL_GIT_COMMIT_SHA, GITHUB_SHA nor git rev-parse HEAD gave a commit',
  );
}

// Outcomes (BR5.5, BR6.2 to BR6.4).
export type PartState = 'changed' | 'unchanged';
export interface UpdatedParts {
  readme: PartState;
  name: PartState;
  bio: PartState;
  website: PartState;
}
export function nothingChanged(): string {
  return 'Nothing changed: README unchanged, name unchanged, bio unchanged, website unchanged';
}
export function updated(parts: UpdatedParts): string {
  return `Profile updated: README ${parts.readme}, name ${parts.name}, bio ${parts.bio}, website ${parts.website}`;
}
export function commitMessage(shortCommit: string): string {
  return `Update profile from brand@${shortCommit}`;
}
export function commitLine(shortCommit: string): string {
  return `README commit: ${commitMessage(shortCommit)}`;
}
export function readmeFailed(error: string): string {
  return `Nothing changed: README update failed: ${error}. Fields not tried.`;
}
export function outcomeUnknown(error: string, repo: string): string {
  return `Outcome unknown: README update failed: ${error}, and GitHub did not confirm the file. Check README.md in ${repo} by hand, then run the workflow again. Fields not tried.`;
}
export function fieldsFailedReadmeChanged(error: string): string {
  return `README updated, fields not updated: ${error}. Run the workflow again to finish.`;
}
export function fieldsFailedReadmeUnchanged(error: string): string {
  return `Nothing changed: README unchanged, fields not updated: ${error}`;
}
/** A field update with no answer that the profile re-read did not confirm (review finding 2). */
export function fieldsOutcomeUnknown(error: string, login: string, readme: PartState): string {
  return `Outcome unknown: profile update failed: ${error}, and GitHub did not confirm the fields. Check the name, bio and website of ${login} by hand, then run the workflow again. README ${readme}.`;
}
export function storedDiffers(field: string): string {
  return `${field}: GitHub stored a different ${field}`;
}

// Errors and the entry scripts (BR6.6).
export function noAnswerLine(op: string, message: string): string {
  return `${op}: no answer from GitHub (${message})`;
}
export function errorLine(op: string, status: number | null, message: string): string {
  if (status === null) {
    return noAnswerLine(op, message);
  }
  return `${op}: GitHub answered ${status} ${message}`.trimEnd();
}
export function unknownOption(arg: string): string {
  return `${PREFIX}unknown option ${arg}`;
}
export function cannotWrite(path: string, reason: string): string {
  return `${PREFIX}cannot write ${path}: ${reason}`;
}
export function cannotWriteSummary(reason: string): string {
  return `${PREFIX}cannot write the summary page: ${reason}`;
}
export function unexpectedError(name: string): string {
  return `${PREFIX}unexpected error (${name})`;
}
