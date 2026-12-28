import type { OPERATIONS } from './copy.ts';

/**
 * The port the publish run talks to GitHub through (u7 logical-components).
 * The adapter in `scripts/github/api.ts` implements it with `fetch`; tests use
 * a fake. Nothing here holds a token.
 */

export type FieldName = 'name' | 'bio' | 'website';

export interface RepoRef {
  owner: string;
  name: string;
}

/** The authenticated user, with `blog` read as `website`. */
export interface RemoteUser {
  login: string;
  id: number;
  name: string | null;
  bio: string | null;
  website: string | null;
}

/** The three fields as GitHub stores them; null and empty text mean the same. */
export type StoredFields = Record<FieldName, string | null>;

/** The profile repository's README.md. `bytes` is undefined when GitHub did not send the content. */
export interface RemoteReadme {
  sha: string;
  bytes: Uint8Array | undefined;
}

export interface CommitIdentity {
  name: string;
  email: string;
}

/** One guarded README write: `sha` is the blob compared against, undefined when creating. */
export interface ReadmeWrite {
  branch: string;
  message: string;
  text: string;
  sha: string | undefined;
  author: CommitIdentity;
}

/** One of the eight GitHub operations, as error lines name them (BR6.6). */
export type Operation = (typeof OPERATIONS)[number];

export interface GitHubClient {
  getUser(): Promise<RemoteUser>;
  getRepository(repo: RepoRef): Promise<{ defaultBranch: string }>;
  /** True when the token may push; false on 401, 403 or 404 (BR4.4). */
  canPush(repo: RepoRef): Promise<boolean>;
  /** Undefined when the file does not exist. */
  getReadme(
    repo: RepoRef,
    branch: string,
    purpose: 'read' | 're-read',
  ): Promise<RemoteReadme | undefined>;
  putReadme(repo: RepoRef, write: ReadmeWrite): Promise<void>;
  /** Sends only the given keys; gives the fields GitHub stored afterwards. */
  updateProfile(
    changes: Partial<Record<FieldName, string>>,
    purpose: 'probe' | 'update',
  ): Promise<StoredFields>;
}

/** The longest error message kept (NFR5.23). */
export const MESSAGE_MAX = 200;

// eslint-disable-next-line no-control-regex -- matching control characters is the point.
const CONTROL = /[\u0000-\u001f\u007f]/g;

/** Control characters become spaces, runs of spaces become one, ends are trimmed, then cut to 200. */
export function shapeMessage(raw: string): string {
  const flat = raw.replace(CONTROL, ' ').replace(/ {2,}/g, ' ').trim();
  return flat.slice(0, MESSAGE_MAX);
}

/**
 * A failed GitHub call: the operation, the HTTP status (null when GitHub did
 * not answer) and a shaped, redacted message. It never carries a `cause`, so
 * no request object, header or token can ride along (BR6.6).
 */
export class GitHubError extends Error {
  readonly operation: Operation;
  readonly status: number | null;

  constructor(operation: Operation, status: number | null, message: string) {
    super(message);
    this.name = 'GitHubError';
    this.operation = operation;
    this.status = status;
  }
}
