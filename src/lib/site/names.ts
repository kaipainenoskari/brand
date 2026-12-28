/**
 * Display names (logical-components "Text helpers"; BR4.3). Pure; they never
 * throw.
 */

/** An agent name without the framework's `aidlc-` prefix and `-agent` suffix. */
export function displayAgentName(agent: string): string {
  let name = agent;
  if (name.startsWith('aidlc-')) {
    name = name.slice('aidlc-'.length);
  }
  if (name.endsWith('-agent')) {
    name = name.slice(0, -'-agent'.length);
  }
  return name === '' ? agent : name;
}

/**
 * A Construction piece's name: the `step-lines.yaml` name when it has one,
 * else the slug without its `u<n>-` prefix, hyphens as spaces and the first
 * letter upper case (BR4.3).
 */
export function unitName(slug: string, units: Readonly<Record<string, string>>): string {
  const named = units[slug]?.trim();
  if (named !== undefined && named !== '') {
    return named;
  }
  const words = slug
    .replace(/^u\d+-/, '')
    .replace(/-/g, ' ')
    .trim();
  if (words === '') {
    return slug;
  }
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** A step's name: its stage name, plus "(attempt n)" when n is above 1. */
export function stepName(step: { stageName: string; attempt: number }): string {
  return step.attempt > 1 ? `${step.stageName} (attempt ${step.attempt})` : step.stageName;
}
