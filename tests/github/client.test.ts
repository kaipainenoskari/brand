import { describe, expect, it } from 'vitest';
import { GitHubError, MESSAGE_MAX, shapeMessage } from '../../src/lib/github/client.ts';

describe('GitHubError (BR6.6)', () => {
  it('keeps operation, status and message, and has no cause', () => {
    const error = new GitHubError('README write', 409, 'conflict');
    expect(error).toBeInstanceOf(Error);
    expect(error.operation).toBe('README write');
    expect(error.status).toBe(409);
    expect(error.message).toBe('conflict');
    expect(error.name).toBe('GitHubError');
    expect('cause' in error).toBe(false);
  });

  it('allows a null status for no answer', () => {
    expect(new GitHubError('user read', null, 'network error').status).toBeNull();
  });
});

describe('shapeMessage (NFR5.23)', () => {
  it('leaves a short line unchanged', () => {
    expect(shapeMessage('Not Found')).toBe('Not Found');
  });

  it('gives one line of 200 characters with no control character from a long input', () => {
    const raw = `${'line one\n'.repeat(50)}\ttab\u0000nul ${'x'.repeat(600)}`;
    expect(raw.length).toBeGreaterThan(1000);
    const shaped = shapeMessage(raw);
    expect(shaped).toHaveLength(MESSAGE_MAX);
    // eslint-disable-next-line no-control-regex
    expect(shaped).not.toMatch(/[\u0000-\u001f\u007f]/);
    expect(shaped).not.toContain('  ');
  });

  it('keeps exactly 200 characters and cuts 201 to 200', () => {
    expect(shapeMessage('a'.repeat(200))).toBe('a'.repeat(200));
    expect(shapeMessage('a'.repeat(201))).toBe('a'.repeat(200));
  });

  it('turns CR LF into one space', () => {
    expect(shapeMessage('first\r\nsecond')).toBe('first second');
  });

  it('keeps empty input empty', () => {
    expect(shapeMessage('')).toBe('');
  });
});
