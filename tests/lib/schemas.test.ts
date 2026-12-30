import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { brandDataSchema, type BrandData } from '../../src/lib/brand/schema.ts';
import { receiptsExportSchema, type ReceiptsExport } from '../../src/lib/receipts/schema.ts';

const validBrand: BrandData = brandDataSchema.parse(
  parse(readFileSync('tests/fixtures/data/brand-valid.yaml', 'utf8')),
);

/** A deep copy of the valid fixture with one change applied. */
function changed(change: (data: BrandData) => void): BrandData {
  const copy = structuredClone(validBrand);
  change(copy);
  return copy;
}

function asRecord(value: object): Record<string, unknown> {
  return value as Record<string, unknown>;
}

const validExport: ReceiptsExport = receiptsExportSchema.parse(
  JSON.parse(readFileSync('tests/fixtures/data/receipts-valid.json', 'utf8')),
);

/** A deep copy of the valid export with one change applied, as plain data. */
function changedExport(change: (data: Record<string, unknown>) => void): unknown {
  const copy = structuredClone(validExport) as unknown as Record<string, unknown>;
  change(copy);
  return copy;
}

function firstOf(data: Record<string, unknown>, list: string): Record<string, unknown> {
  const items = data[list] as Record<string, unknown>[];
  const first = items[0];
  if (first === undefined) {
    throw new Error(`the valid export has no ${list}`);
  }
  return first;
}

function issuePaths(result: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) {
  return result.error?.issues.map((issue) => issue.path.join('.')) ?? [];
}

function issueMessages(result: { error?: { issues: { message: string }[] } }) {
  return result.error?.issues.map((issue) => issue.message) ?? [];
}

describe('brand data schema', () => {
  it('accepts the valid full fixture', () => {
    expect(brandDataSchema.safeParse(validBrand).success).toBe(true);
  });

  it('refuses an unknown key, naming its path', () => {
    const result = brandDataSchema.safeParse({ ...validBrand, nmae: 'typo' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.code).toBe('unrecognized_keys');
  });

  it('refuses a location key in the profile (NFR6.1)', () => {
    const result = brandDataSchema.safeParse(
      changed((data) => {
        asRecord(data.profile)['location'] = 'Somewhere';
      }),
    );
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.code).toBe('unrecognized_keys');
    expect(issuePaths(result)).toContain('profile');
  });

  it('refuses a plain @ email', () => {
    const result = brandDataSchema.safeParse(
      changed((data) => {
        data.profile.email = ['test.person', 'example.com'].join('@');
      }),
    );
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual(['profile.email']);
  });

  it('refuses an end date before the start, naming the entry id', () => {
    const result = brandDataSchema.safeParse(
      changed((data) => {
        const entry = data.experience[1];
        if (entry) entry.end = '2021-01';
      }),
    );
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual(['experience.1.end']);
    expect(issueMessages(result)[0]).toContain('"earlier-job"');
  });

  it('refuses month 13', () => {
    const result = brandDataSchema.safeParse(
      changed((data) => {
        const entry = data.education[0];
        if (entry) entry.start = '2022-13';
      }),
    );
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toContain('education.0.start');
  });

  it('refuses a duplicate experience id', () => {
    const result = brandDataSchema.safeParse(
      changed((data) => {
        const entry = data.experience[1];
        if (entry) entry.id = 'first-job';
      }),
    );
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual(['experience.1.id']);
    expect(issueMessages(result)[0]).toBe('duplicate id "first-job"');
  });

  it('refuses a wrong claim order, naming the expected and found order', () => {
    const result = brandDataSchema.safeParse(
      changed((data) => {
        data.claims.reverse();
      }),
    );
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual(['claims']);
    expect(issueMessages(result)[0]).toBe(
      'claims must be exactly ownership, trust, applied-ai, scaling-to-team in that order; found scaling-to-team, applied-ai, trust, ownership',
    );
  });

  it('refuses a fifth claim', () => {
    const result = brandDataSchema.safeParse(
      changed((data) => {
        const first = data.claims[0];
        if (first) data.claims.push(structuredClone(first));
      }),
    );
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual(['claims']);
  });

  it('refuses a repeated receipt key within a claim', () => {
    const result = brandDataSchema.safeParse(
      changed((data) => {
        const claim = data.claims[0];
        if (claim) claim.receiptKeys = ['stages-done', 'stages-done'];
      }),
    );
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual(['claims.0.receiptKeys.1']);
  });

  it.each(['https://evil.example/x', '//evil.example/x', 'work', '/work/../x', 'javascript:x'])(
    'refuses the off-site or unsafe link.href %s',
    (href) => {
      const result = brandDataSchema.safeParse(
        changed((data) => {
          const claim = data.claims[1];
          if (claim) claim.link.href = href;
        }),
      );
      expect(result.success).toBe(false);
      expect(issuePaths(result)).toContain('claims.1.link.href');
    },
  );

  it('refuses ".." in the photo path', () => {
    const result = brandDataSchema.safeParse(
      changed((data) => {
        if (data.profile.photo) data.profile.photo.src = 'src/assets/../secret.jpg';
      }),
    );
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual(['profile.photo.src']);
  });

  it('accepts a .webp photo, which can be transparent', () => {
    const result = brandDataSchema.safeParse(
      changed((data) => {
        if (data.profile.photo) data.profile.photo.src = 'src/assets/photo.webp';
      }),
    );
    expect(result.success).toBe(true);
  });

  it('refuses a .png photo', () => {
    const result = brandDataSchema.safeParse(
      changed((data) => {
        if (data.profile.photo) data.profile.photo.src = 'src/assets/photo.png';
      }),
    );
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual(['profile.photo.src']);
  });

  it('refuses a short bio of 161 characters and accepts 160', () => {
    const tooLong = brandDataSchema.safeParse(
      changed((data) => {
        data.profile.shortBio = 'x'.repeat(161);
      }),
    );
    expect(tooLong.success).toBe(false);
    expect(issuePaths(tooLong)).toEqual(['profile.shortBio']);
    const atLimit = changed((data) => {
      data.profile.shortBio = 'x'.repeat(160);
    });
    expect(brandDataSchema.safeParse(atLimit).success).toBe(true);
  });

  it('allows no other projects, and an optional line about life outside work', () => {
    const outside = (line: string) =>
      brandDataSchema.safeParse(
        changed((data) => {
          data.projects = [];
          data.profile.outsideWork = line;
        }),
      );
    expect(validBrand.profile.outsideWork).toBeUndefined();
    expect(outside('Outside work I play chess.').success).toBe(true);
    expect(issuePaths(outside(' '))).toEqual(['profile.outsideWork']);
  });

  it('refuses a non-https URL and a GitHub link off github.com', () => {
    const plainHttp = brandDataSchema.safeParse(
      changed((data) => {
        data.profile.links.site = 'http://example.com';
        const project = data.projects[0];
        if (project) project.url = 'http://example.com/project';
      }),
    );
    expect(plainHttp.success).toBe(false);
    expect(issuePaths(plainHttp)).toEqual(['profile.links.site', 'projects.0.url']);

    const offSite = brandDataSchema.safeParse(
      changed((data) => {
        data.profile.links.github = 'https://gitlab.com/test-person';
        data.profile.links.linkedin = 'https://linkedin.com/in/test-person';
      }),
    );
    expect(offSite.success).toBe(false);
    expect(issuePaths(offSite)).toEqual(['profile.links.github', 'profile.links.linkedin']);
  });

  it('accepts a TODO: draft in links.linkedin', () => {
    const data = changed((copy) => {
      copy.profile.links.linkedin = 'TODO: LinkedIn profile URL';
    });
    expect(brandDataSchema.safeParse(data).success).toBe(true);
  });

  it('accepts empty receiptKeys and a missing photo', () => {
    const data = changed((copy) => {
      const claim = copy.claims[1];
      if (claim) claim.receiptKeys = [];
      delete copy.profile.photo;
    });
    expect(brandDataSchema.safeParse(data).success).toBe(true);
  });
});

describe('receipts export schema', () => {
  it('accepts a valid v2 export', () => {
    expect(receiptsExportSchema.safeParse(validExport).success).toBe(true);
    expect(validExport.formatVersion).toBe(2);
    expect(validExport.countingRuleVersion).toBe(3);
  });

  it('refuses formatVersion 1', () => {
    const result = receiptsExportSchema.safeParse({ ...validExport, formatVersion: 1 });
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toContain('formatVersion');
  });

  it.each([2, 4])('refuses countingRuleVersion %i (NFR11.3)', (version) => {
    const result = receiptsExportSchema.safeParse({ ...validExport, countingRuleVersion: version });
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual(['countingRuleVersion']);
  });

  it('refuses an export without recordsDigest, naming the field', () => {
    const result = receiptsExportSchema.safeParse(
      changedExport((data) => {
        delete data['recordsDigest'];
      }),
    );
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual(['recordsDigest']);
  });

  it.each(['laps', 'events', 'agents', 'context', 'loops', 'timeline'])(
    'refuses an extra key in %s (strict objects, NFR8.2)',
    (list) => {
      const result = receiptsExportSchema.safeParse(
        changedExport((data) => {
          firstOf(data, list)['text'] = 'copied free text';
        }),
      );
      expect(result.success).toBe(false);
      expect(result.error?.issues[0]?.code).toBe('unrecognized_keys');
      expect(issuePaths(result)).toEqual([`${list}.0`]);
    },
  );

  it('refuses an extra top-level key', () => {
    const result = receiptsExportSchema.safeParse({ ...validExport, loop: [] });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.code).toBe('unrecognized_keys');
  });

  it.each(['Aidlc Reviewer', 'reviewer!', 'Upper-Case', 'double--hyphen'])(
    'refuses the non-slug agent %s (NFR8.4)',
    (agent) => {
      const result = receiptsExportSchema.safeParse(
        changedExport((data) => {
          firstOf(data, 'agents')['agent'] = agent;
        }),
      );
      expect(result.success).toBe(false);
      expect(issuePaths(result)).toEqual(['agents.0.agent']);
    },
  );

  it('refuses a non-slug event stage and Unit (NFR8.4)', () => {
    const result = receiptsExportSchema.safeParse(
      changedExport((data) => {
        const event = firstOf(data, 'events');
        event['stage'] = 'Intent Capture';
        event['unit'] = 'u1 demo';
      }),
    );
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual(['events.0.stage', 'events.0.unit']);
  });

  it.each([
    ['agents', 'recordHref', 'https://github.com/x/aidlc-state.md'],
    ['context', 'recordHref', '../outside/team.md'],
    ['laps', 'reviewHref', '/abs/review-01.md'],
    ['agents', 'recordHref', 'aidlc\\state.md'],
  ])('refuses the %s %s %s (NFR8.3)', (list, field, href) => {
    const result = receiptsExportSchema.safeParse(
      changedExport((data) => {
        firstOf(data, list)[field] = href;
      }),
    );
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual([`${list}.0.${field}`]);
  });

  it('refuses an approval href with a scheme', () => {
    const result = receiptsExportSchema.safeParse(
      changedExport((data) => {
        const loop = firstOf(data, 'loops');
        loop['approval'] = { kind: 'gate', at: '2026-12-14T09:15:00Z', href: 'javascript:x' };
      }),
    );
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual(['loops.0.approval.href']);
  });

  it.each(['../x', 'C:\\x', '/x', 'a?b'])('refuses the sourcePath %s', (sourcePath) => {
    const receipts = [{ ...validExport.receipts[0], sourcePath }];
    const result = receiptsExportSchema.safeParse({ ...validExport, receipts });
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toContain('receipts.0.sourcePath');
  });

  it('refuses an unknown receipt key', () => {
    const receipts = [{ ...validExport.receipts[0], key: 'lines-of-code' }];
    const result = receiptsExportSchema.safeParse({ ...validExport, receipts });
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual(['receipts.0.key']);
  });
});
