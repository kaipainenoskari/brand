/**
 * The fixed integer viewBoxes (u6 performance-design "Layout shift"; NFR1.8).
 * The record never changes a viewBox: layouts scale their parts to fit.
 */

export const VIEWBOX = {
  agentGraph: { wide: [1000, 420], phone: [360, 720] },
  chartFull: { wide: [1000, 360], phone: [360, 300] },
  chartCompact: { wide: [640, 240], phone: [360, 220] },
  general: { guide: [640, 320], card: [320, 160], thumbnail: [160, 90] },
} as const;
