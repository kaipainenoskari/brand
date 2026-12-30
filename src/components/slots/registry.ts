import type { MethodVariant } from '../../lib/site/types.ts';

/**
 * The diagram slot registry (frontend-components "Diagram slots (the U6
 * contract)"): the names, their variants and the props a filled slot takes.
 * U6 fills every slot in `filled.ts`, which maps each name to its component.
 */

export const SLOT_NAMES = [
  'home-hero',
  'method-overview',
  'work-agent-graph',
  'work-loop',
  'guide-card-thumbnail',
  'guide-general',
  'guide-in-this-build-chart',
] as const;

export type SlotName = (typeof SLOT_NAMES)[number];

/** The variants each slot takes; an empty list means the slot has none. */
export const SLOT_VARIANTS: Record<SlotName, readonly MethodVariant[]> = {
  'home-hero': [],
  'method-overview': ['agent-graph', 'loop'],
  'work-agent-graph': [],
  'work-loop': [],
  'guide-card-thumbnail': ['agent-graph', 'loop'],
  'guide-general': ['agent-graph', 'loop'],
  'guide-in-this-build-chart': [],
};

/** What a filled slot's component receives. */
export interface SlotProps {
  name: SlotName;
  variant?: MethodVariant | undefined;
  data?: unknown;
}

/** An Astro component, as U6 will register it. */
export type SlotComponent = (props: SlotProps) => unknown;

/** A variant the slot does not take is a programming error. */
export function checkVariant(name: SlotName, variant: MethodVariant | undefined): void {
  const allowed = SLOT_VARIANTS[name];
  if (variant === undefined ? allowed.length > 0 : !allowed.includes(variant)) {
    throw new Error(`slot ${name} does not take the variant ${variant ?? '(none)'}`);
  }
}
