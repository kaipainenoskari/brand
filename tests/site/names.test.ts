import { describe, expect, it } from 'vitest';
import { displayAgentName, stepName, unitName } from '../../src/lib/site/names.ts';

describe('displayAgentName', () => {
  it('drops the aidlc- prefix and the -agent suffix', () => {
    expect(displayAgentName('aidlc-architecture-reviewer-agent')).toBe('architecture-reviewer');
    expect(displayAgentName('aidlc-product-lead-agent')).toBe('product-lead');
  });

  it('leaves a name without them as it is', () => {
    expect(displayAgentName('orchestrator')).toBe('orchestrator');
  });

  it('drops only one side when only one is there', () => {
    expect(displayAgentName('aidlc-developer')).toBe('developer');
    expect(displayAgentName('helper-agent')).toBe('helper');
  });
});

describe('unitName', () => {
  it('uses the name from step-lines.yaml when there is one', () => {
    expect(unitName('u1-skeleton', { 'u1-skeleton': 'Skeleton' })).toBe('Skeleton');
  });

  it('derives the name from the slug otherwise', () => {
    expect(unitName('u5-site-pages', {})).toBe('Site pages');
    expect(unitName('u12-brand-data', { other: 'Other' })).toBe('Brand data');
  });

  it('ignores a blank name from the file', () => {
    expect(unitName('u2-brand-data', { 'u2-brand-data': '  ' })).toBe('Brand data');
  });
});

describe('stepName', () => {
  it('is the stage name on attempt 1', () => {
    expect(stepName({ stageName: 'Rough Mockups', attempt: 1 })).toBe('Rough Mockups');
  });

  it('adds the attempt from attempt 2', () => {
    expect(stepName({ stageName: 'Rough Mockups', attempt: 2 })).toBe('Rough Mockups (attempt 2)');
  });
});
