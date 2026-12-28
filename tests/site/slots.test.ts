import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  checkVariant,
  SLOT_NAMES,
  SLOT_VARIANTS,
  type SlotName,
} from '../../src/components/slots/registry.ts';

describe('the slot registry', () => {
  it('fills all seven names in filled.ts, none left null (u6 Step 13)', () => {
    const source = readFileSync('src/components/slots/filled.ts', 'utf8');
    expect(SLOT_NAMES).toHaveLength(7);
    for (const name of SLOT_NAMES) {
      expect(source).toMatch(new RegExp(`'${name}': \\w+ as SlotComponent`));
    }
    expect(source).not.toMatch(/:\s*null\s*,/);
  });

  it('rejects an unknown name at type level', () => {
    // @ts-expect-error: 'home-footer' is not a slot name.
    const bad: SlotName = 'home-footer';
    expect(SLOT_NAMES).not.toContain(bad);
  });

  it('takes the method variants only where a slot has them', () => {
    expect(SLOT_VARIANTS['method-overview']).toEqual(['agent-graph', 'loop']);
    expect(SLOT_VARIANTS['guide-card-thumbnail']).toEqual(['agent-graph', 'loop']);
    expect(SLOT_VARIANTS['guide-general']).toEqual(['agent-graph', 'loop']);
    expect(SLOT_VARIANTS['home-hero']).toEqual([]);
    expect(SLOT_VARIANTS['work-loop']).toEqual([]);
  });

  it('refuses a missing variant, a variant where none is taken, and passes the right ones', () => {
    expect(() => checkVariant('method-overview', 'loop')).not.toThrow();
    expect(() => checkVariant('home-hero', undefined)).not.toThrow();
    expect(() => checkVariant('method-overview', undefined)).toThrow(
      'slot method-overview does not take the variant (none)',
    );
    expect(() => checkVariant('work-loop', 'loop')).toThrow(
      'slot work-loop does not take the variant loop',
    );
  });
});
