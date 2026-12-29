import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cssFileProblems } from '../../scripts/verify/css.ts';

/*
 * The source guard (NFR10.16, NFR12.1, NFR4.2): no Astro file may ship
 * client code, inline styles or raw HTML, and the font is self-hosted from
 * src/assets, never through an @fontsource CSS import.
 */

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name).replaceAll('\\', '/');
    return entry.isDirectory() ? walk(path) : [path];
  });
}

const ASTRO_BANNED: [string, RegExp][] = [
  ['client:', /\bclient:[a-z]/],
  ['is:inline', /\bis:inline\b/],
  ['define:vars', /\bdefine:vars\b/],
  ['set:html', /\bset:html\b/],
  ['<script', /<script\b/i],
  ['style=', /\sstyle\s*=/i],
];

/** The files that may load a script, each its own (home loop story, work scene and reading pages designs). */
const SCRIPTS: Readonly<Record<string, string>> = {
  'src/components/diagrams/ThreadSection.astro': '<script src="../../scripts/thread.ts"></script>',
  'src/components/diagrams/WorkScene.astro': '<script src="../../scripts/work.ts"></script>',
  'src/components/diagrams/GuideDrawing.astro': '<script src="../../scripts/guide.ts"></script>',
  'src/pages/about.astro': '<script src="../scripts/about.ts"></script>',
};

export function astroProblems(file: string, source: string): string[] {
  const own = source.replace(SCRIPTS[file] ?? '', '');
  return ASTRO_BANNED.filter(([, pattern]) => pattern.test(own)).map(
    ([name]) => `${file}: ${name}`,
  );
}

export function fontsourceProblems(file: string, source: string): string[] {
  return /@fontsource/.test(source) &&
    /\.(css|astro|ts|mdx?)$/.test(file) &&
    /import\s+['"]@fontsource|@import\s+['"]?(?:url\()?['"]?@fontsource/.test(source)
    ? [`${file}: @fontsource CSS import`]
    : [];
}

const files = walk('src');

describe('the guard itself', () => {
  it.each(ASTRO_BANNED.map(([name]) => name))('catches %s', (name) => {
    const sample: Record<string, string> = {
      'client:': '<Chart client:load />',
      'is:inline': '<script is:inline>1</script>',
      'define:vars': '<style define:vars={{ a }}></style>',
      'set:html': '<div set:html={html} />',
      '<script': '<script>1</script>',
      'style=': '<p style="color:red">a</p>',
    };
    expect(astroProblems('x.astro', sample[name]!)).toContain(`x.astro: ${name}`);
  });

  it.each(Object.entries(SCRIPTS))(
    'lets %s load its own script, once, and no other',
    (file, tag) => {
      expect(astroProblems(file, tag)).toEqual([]);
      expect(astroProblems(file, tag + tag)).toHaveLength(1);
      expect(astroProblems('src/pages/index.astro', tag)).toHaveLength(1);
      expect(astroProblems(file, '<script src="./other.ts"></script>')).toHaveLength(1);
    },
  );

  it('passes a clean component, and does not take data-style= for style=', () => {
    expect(
      astroProblems('x.astro', '---\nconst a = 1;\n---\n<p class="a" data-style="b">{a}</p>'),
    ).toEqual([]);
  });

  it('catches both forms of @fontsource import and passes a plain mention', () => {
    expect(fontsourceProblems('a.ts', "import '@fontsource-variable/source-sans-3';")).toHaveLength(
      1,
    );
    expect(
      fontsourceProblems('a.css', "@import '@fontsource-variable/source-sans-3/wght.css';"),
    ).toHaveLength(1);
    expect(fontsourceProblems('a.ts', '// copied from @fontsource-variable/source-sans-3')).toEqual(
      [],
    );
  });
});

describe('src/', () => {
  it('holds no banned Astro directive or tag', () => {
    const astro = files.filter((file) => file.endsWith('.astro'));
    expect(astro.length).toBeGreaterThan(0);
    expect(astro.flatMap((file) => astroProblems(file, readFileSync(file, 'utf8')))).toEqual([]);
  });

  it('imports no @fontsource CSS', () => {
    expect(files.flatMap((file) => fontsourceProblems(file, readFileSync(file, 'utf8')))).toEqual(
      [],
    );
  });

  it('keeps every stylesheet free of motion, gradients and off-site urls', () => {
    const css = files.filter((file) => file.endsWith('.css'));
    expect(css).toEqual([
      'src/styles/diagrams.css',
      'src/styles/full.css',
      'src/styles/guide-drawing.css',
      'src/styles/loose.css',
      'src/styles/reading.css',
      'src/styles/scene.css',
      'src/styles/site.css',
      'src/styles/thread.css',
      'src/styles/tokens.css',
    ]);
    expect(css.flatMap((file) => cssFileProblems(file, readFileSync(file, 'utf8')))).toEqual([]);
  });
});
