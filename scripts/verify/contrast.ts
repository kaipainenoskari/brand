import { stripComments } from './css.ts';

/**
 * Colour tokens and WCAG 2.1 contrast (NFR2.4; TS-16). Used by the Vitest
 * contrast test, not by `verify:built`. Only six-digit hex values are
 * accepted, so every token can be checked exactly.
 */

/** The dark set the screen always shows, and the light set for print. */
export interface Tokens {
  screen: Record<string, string>;
  print: Record<string, string>;
}

const HEX = /^#[0-9a-f]{6}$/i;

function declarations(block: string): Record<string, string> {
  const found: Record<string, string> = {};
  for (const match of block.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;}]+)/gi)) {
    found[match[1]!] = match[2]!.trim();
  }
  return found;
}

/** The `:root` block of `text` that is not inside an `@media` rule. */
function rootOutsideMedia(text: string): string {
  const withoutMedia = text.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  return /:root\s*\{([^}]*)\}/.exec(withoutMedia)?.[1] ?? '';
}

function rootInPrint(text: string): string {
  const media = /@media\s+print\s*\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}/.exec(text)?.[1] ?? '';
  return /:root\s*\{([^}]*)\}/.exec(media)?.[1] ?? '';
}

/**
 * Reads the named colour tokens for the screen and for paper. Throws, naming the token and
 * the mode, when one is missing or is not a six-digit hex.
 */
export function parseTokens(css: string, names: readonly string[]): Tokens {
  const text = stripComments(css);
  const modes = {
    screen: declarations(rootOutsideMedia(text)),
    print: declarations(rootInPrint(text)),
  };
  const tokens: Tokens = { screen: {}, print: {} };
  for (const mode of ['screen', 'print'] as const) {
    for (const name of names) {
      const value = modes[mode][name];
      if (value === undefined) {
        throw new Error(`token ${name} is missing in ${mode} mode`);
      }
      if (!HEX.test(value)) {
        throw new Error(
          `token ${name} in ${mode} mode is ${value}; only six-digit hex is accepted`,
        );
      }
      tokens[mode][name] = value.toLowerCase();
    }
  }
  return tokens;
}

function channel(hex: string, offset: number): number {
  const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/** WCAG 2.1 relative luminance of a six-digit hex colour. */
export function luminance(hex: string): number {
  if (!HEX.test(hex)) {
    throw new Error(`${hex} is not a six-digit hex colour`);
  }
  return 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
}

/** The WCAG 2.1 contrast ratio of two colours, from 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (lighter + 0.05) / (darker + 0.05);
}
