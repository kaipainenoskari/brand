import GuideCardThumbnail from './GuideCardThumbnail.astro';
import GuideGeneral from './GuideGeneral.astro';
import GuideInThisBuildChart from './GuideInThisBuildChart.astro';
import HomeHero from './HomeHero.astro';
import MethodOverview from './MethodOverview.astro';
import type { SlotComponent, SlotName } from './registry.ts';
import WorkAgentGraph from './WorkAgentGraph.astro';
import WorkLoopSlot from './WorkLoopSlot.astro';

/**
 * The filled diagram slots (u6 Step 13): each name maps to the wrapper that
 * sets its size, variant, page and `data-slot`. Kept apart from registry.ts
 * so the names and variants stay importable without any `.astro` file.
 */
export const SLOT_REGISTRY: Record<SlotName, SlotComponent | null> = {
  'home-hero': HomeHero as SlotComponent,
  'method-overview': MethodOverview as SlotComponent,
  'work-agent-graph': WorkAgentGraph as SlotComponent,
  'work-loop': WorkLoopSlot as SlotComponent,
  'guide-card-thumbnail': GuideCardThumbnail as SlotComponent,
  'guide-general': GuideGeneral as SlotComponent,
  'guide-in-this-build-chart': GuideInThisBuildChart as SlotComponent,
};

/** The registered component for a slot, or null while it is empty. */
export function slotComponent(name: SlotName): SlotComponent | null {
  return SLOT_REGISTRY[name];
}
