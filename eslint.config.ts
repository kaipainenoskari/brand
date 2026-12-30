import js from '@eslint/js';
import astro from 'eslint-plugin-astro';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

// Network modules the receipts command must never use (security-design NFR5.8).
const networkModules = ['http', 'https', 'net', 'tls', 'dns', 'dgram', 'http2', 'undici'];

function bannedImports(
  modules: readonly string[],
  message = 'The receipts command only reads local files: no network modules.',
) {
  return modules.flatMap((name) => [
    { name, message },
    { name: `node:${name}`, message },
  ]);
}

// The GitHub profile scripts (u7): the network only through fetch in api.ts.
const githubScriptMessage =
  'The GitHub profile scripts reach GitHub only through fetch in scripts/github/api.ts: no network or process modules.';

// u8: the LinkedIn checklist scripts read and write local files only, and read no environment.
const linkedinScriptMessage =
  'The LinkedIn checklist scripts import only their own files, src/lib/{brand,linkedin,text,writing}, node:fs/promises and node:path: no network, process or GitHub code.';
const linkedinEnvMessage = 'The LinkedIn checklist scripts read no environment variable.';
const linkedinEnvSelectors = [
  "MemberExpression[object.name='process'][property.name='env']", // process.env
  "MemberExpression[object.name='process'][computed=true]", // process['env']
  "VariableDeclarator[init.name='process'][id.type='ObjectPattern']", // const { env } = process
  "AssignmentExpression[right.name='process'][left.type='ObjectPattern']", // ({ env } = process)
  "MemberExpression[object.type='MetaProperty'][property.name='env']", // import.meta.env
];
const linkedinScriptAllowList =
  '^(?!\\./[a-z0-9-]+\\.ts$|\\.\\./\\.\\./src/lib/(?:brand|linkedin|text|writing)/[a-z0-9-]+\\.ts$|node:(?:fs/promises|path)$)';

// u7 P3: the profile scripts never use the site library, nor the receipts library beyond commit.ts.
const githubImportPatterns = [
  {
    group: ['**/lib/site', '**/lib/site/**'],
    message: 'The GitHub profile never imports src/lib/site.',
  },
  {
    group: ['**/lib/receipts/*', '!**/lib/receipts/commit.ts'],
    message: 'From src/lib/receipts the GitHub profile imports only commit.ts.',
  },
];

// u7 G1, u8: a pure library reads no clock, environment, file or network.
function pureGlobals(folder: string) {
  return [
    'fetch',
    'WebSocket',
    'XMLHttpRequest',
    'process',
    'Bun',
    'Date',
    'performance',
    'globalThis',
  ].map((name) => ({
    name,
    message: `${folder} is pure: no network, environment, clock or runtime globals.`,
  }));
}

// u8: a pure library uses no import.meta and no dynamic import.
function pureSyntax(folder: string) {
  return [
    { selector: 'MetaProperty', message: `${folder} is pure: no import.meta.` },
    { selector: 'ImportExpression', message: `${folder} is pure: no dynamic import.` },
  ];
}

const githubLibraryGlobals = pureGlobals('src/lib/github');

// u9: launch reads and compares; it never writes, and only check-process.ts starts a process.
const launchValueFiles = [
  'brand/(?:drafts|schema)',
  'receipts/(?:proof|link)',
  'writing/(?:split|scan|paths|schema|order|terms)',
  'site/(?:views/profile|copy|page-id)',
  'github/render',
  'linkedin/(?:render|copy|fields)',
  'text/markdown',
].join('|');

// `own`: the folder's own files. `up`: the way to src/lib/, as a pattern.
function launchLibraryPatterns(own: string, up: string) {
  const integration = `${up}\\.\\./integrations/shown-numbers\\.ts`;
  return [
    {
      regex: '^(?!\\.{1,2}/)|(?:^|/)scripts/',
      message: 'src/lib/launch is pure: no package, no Node module and nothing from scripts/.',
    },
    {
      regex: `^(?!${own}$|${up}(?:${launchValueFiles})\\.ts$|${integration}$)\\.`,
      allowTypeImports: true,
      message: 'src/lib/launch takes values only from the files listed in eslint.config.ts.',
    },
    {
      regex: `^${up}writing/terms\\.ts$`,
      allowImportNames: ['findTerms'],
      allowTypeImports: true,
      message: 'From writing/terms.ts, src/lib/launch imports only findTerms.',
    },
    {
      regex: `^${up}linkedin/fields\\.ts$`,
      allowImportNames: ['currentEntryIndex'],
      allowTypeImports: true,
      message: 'From linkedin/fields.ts, src/lib/launch imports only currentEntryIndex.',
    },
    {
      regex: `^${integration}$`,
      allowImportNames: ['unresolvedWarnings'],
      allowTypeImports: true,
      message: 'From shown-numbers.ts, src/lib/launch imports only unresolvedWarnings.',
    },
  ];
}

const launchScriptMessage =
  'Launch imports only the files listed in eslint.config.ts: no network, git, publishing or writing code.';
const launchReadMessage = 'Launch only reads files: statSync, readFile and readdir.';
const launchScriptFiles =
  '\\./[a-z0-9-]+|\\.\\./verify/(?:page|record-links)|\\.\\./\\.\\./src/lib/(?:launch/(?:items/)?[a-z0-9-]+|brand/load|receipts/(?:load|proof|facts/index)|writing/(?:load|terms|paths)|linkedin/(?:render|snapshot)|github/render|site/page-id)';

function launchScriptImports(startsProcess: boolean) {
  const nodeFiles = startsProcess ? 'fs|fs/promises|path|child_process' : 'fs|fs/promises|path';
  const only = (name: string, allowImportNames: string[], message: string) => ({
    name,
    allowImportNames,
    allowTypeImports: true,
    message,
  });
  return {
    paths: [
      ...bannedImports(
        [...networkModules, ...(startsProcess ? [] : ['child_process'])],
        launchScriptMessage,
      ),
      only('node:fs', ['statSync'], launchReadMessage),
      only('node:fs/promises', ['readFile', 'readdir'], launchReadMessage),
      ...(startsProcess ? [only('node:child_process', ['spawn'], launchScriptMessage)] : []),
    ],
    patterns: [
      {
        regex: `^(?!(?:${launchScriptFiles})\\.ts$|node:(?:${nodeFiles})$)`,
        allowTypeImports: true,
        message: launchScriptMessage,
      },
    ],
  };
}

// The receipts library never depends on the site library (u5 logical-components "Import direction lint").
const siteImportPatterns = [
  {
    group: ['**/site/**', '**/lib/site', '**/lib/site/**'],
    message: 'src/lib/receipts never imports src/lib/site.',
  },
];

const bannedGlobals = [
  { name: 'fetch', message: 'The receipts command never calls the network.' },
  { name: 'WebSocket', message: 'The receipts command never calls the network.' },
  { name: 'XMLHttpRequest', message: 'The receipts command never calls the network.' },
];

export default defineConfig(
  {
    ignores: [
      'dist/',
      '.astro/',
      'coverage/',
      '.claude/',
      'aidlc/',
      'docs/',
      'tests/.tmp/',
      'tests/fixtures/site-build/',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  astro.configs.recommended,
  {
    // The receipts command and the record readers the build shares with it (u3 NFR5.10),
    // and the writing loader and its check script, which only read local files (u4 NFR5.10).
    files: [
      'scripts/receipts/**/*.ts',
      'src/lib/receipts/**/*.ts',
      'src/lib/writing/**/*.ts',
      'scripts/writing-check.ts',
    ],
    ignores: ['scripts/receipts/git.ts', 'src/lib/receipts/commit.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: bannedImports([...networkModules, 'child_process']) },
      ],
      'no-restricted-globals': ['error', ...bannedGlobals],
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[object.name='Bun']:not([property.name=/^(file|write)$/])",
          message:
            'Only Bun.file and Bun.write are allowed in the receipts command; git runs in git.ts.',
        },
      ],
    },
  },
  {
    // The receipts library: the same bans, plus no import of the site library (u5).
    files: ['src/lib/receipts/**/*.ts'],
    ignores: ['src/lib/receipts/commit.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: bannedImports([...networkModules, 'child_process']),
          patterns: siteImportPatterns,
        },
      ],
    },
  },
  {
    // The two files allowed to start a local git process (rev-parse / status); never the network.
    files: ['scripts/receipts/git.ts', 'src/lib/receipts/commit.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: bannedImports(networkModules), patterns: siteImportPatterns },
      ],
      'no-restricted-globals': ['error', ...bannedGlobals],
    },
  },
  {
    // u7 G1: the pure GitHub profile library imports only its own files, brand and
    // writing (values from schema, order, paths, types and drafts; anything as a
    // type). The build commit is worked out by scripts/github/publish.ts and handed
    // in, so nothing here reaches receipts/commit.ts or git (code review finding 4).
    files: ['src/lib/github/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!\\./[a-z0-9-]+\\.ts$|\\.\\./(?:brand|text|writing)/[a-z0-9-]+\\.ts$)',
              message:
                'src/lib/github imports only its own files, src/lib/brand, src/lib/writing and src/lib/text.',
            },
            {
              regex:
                '^\\.\\./(?:brand|writing)/(?!(?:schema|order|paths|types|drafts)\\.ts$)[a-z0-9-]+\\.ts$',
              allowTypeImports: true,
              message:
                'From brand and writing, src/lib/github imports values only from schema, order, paths, types and drafts; use import type for the rest.',
            },
          ],
        },
      ],
      'no-restricted-globals': ['error', ...githubLibraryGlobals],
      'no-restricted-syntax': [
        'error',
        { selector: 'MetaProperty', message: 'src/lib/github is pure: no import.meta.' },
        { selector: 'ImportExpression', message: 'src/lib/github is pure: no dynamic import.' },
      ],
    },
  },
  {
    // u7 S1: the profile scripts use no network or process module.
    files: ['scripts/github/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: bannedImports([...networkModules, 'child_process'], githubScriptMessage),
          patterns: githubImportPatterns,
        },
      ],
    },
  },
  {
    // u7 S2: only api.ts may call fetch.
    files: ['scripts/github/**/*.ts'],
    ignores: ['scripts/github/api.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...['fetch', 'WebSocket', 'XMLHttpRequest', 'Bun'].map((name) => ({
          name,
          message: githubScriptMessage,
        })),
      ],
    },
  },
  {
    // u7 S3: the adapter calls fetch and nothing else of the network.
    files: ['scripts/github/api.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...['WebSocket', 'XMLHttpRequest', 'Bun'].map((name) => ({
          name,
          message: githubScriptMessage,
        })),
      ],
    },
  },
  {
    // u8 step 3: the shared text helpers are pure and import only brand/schema.ts.
    files: ['src/lib/text/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!\\./[a-z0-9-]+\\.ts$|\\.\\./brand/schema\\.ts$)',
              message: 'src/lib/text imports only its own files and src/lib/brand/schema.ts.',
            },
          ],
        },
      ],
      'no-restricted-globals': ['error', ...pureGlobals('src/lib/text')],
      'no-restricted-syntax': ['error', ...pureSyntax('src/lib/text')],
    },
  },
  {
    // u8 step 4 (BR1.7, BR7.1, NFR5.27): the checklist library is pure and never
    // imports U7, site or receipts code.
    files: ['src/lib/linkedin/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!\\./[a-z0-9-]+\\.ts$|\\.\\./(?:brand|text|writing)/[a-z0-9-]+\\.ts$)',
              message:
                'src/lib/linkedin imports only its own files, src/lib/brand, src/lib/writing and src/lib/text.',
            },
            {
              regex:
                '^\\.\\./(?:brand|writing)/(?!(?:schema|order|paths|types|drafts)\\.ts$)[a-z0-9-]+\\.ts$',
              allowTypeImports: true,
              message:
                'From brand and writing, src/lib/linkedin imports values only from schema, order, paths, types and drafts; use import type for the rest.',
            },
          ],
        },
      ],
      'no-restricted-globals': ['error', ...pureGlobals('src/lib/linkedin')],
      'no-restricted-syntax': ['error', ...pureSyntax('src/lib/linkedin')],
    },
  },
  {
    // u8 step 5 (NFR5.25 to NFR5.27, NFR8.8): the checklist scripts read and write local files only.
    files: ['scripts/linkedin/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: bannedImports([...networkModules, 'child_process'], linkedinScriptMessage),
          patterns: [{ regex: linkedinScriptAllowList, message: linkedinScriptMessage }],
        },
      ],
      'no-restricted-globals': [
        'error',
        ...['fetch', 'WebSocket', 'XMLHttpRequest', 'Bun'].map((name) => ({
          name,
          message: linkedinScriptMessage,
        })),
      ],
      'no-restricted-syntax': [
        'error',
        ...linkedinEnvSelectors.map((selector) => ({ selector, message: linkedinEnvMessage })),
      ],
    },
  },
  {
    // u6 TS-U6-5 (NFR5.28): the diagram library is pure; own files, and receipts/schema.ts as types only.
    files: ['src/lib/diagrams/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!\\./[a-z0-9-]+\\.ts$|\\.\\./receipts/schema\\.ts$)',
              message:
                'src/lib/diagrams imports only its own files and src/lib/receipts/schema.ts.',
            },
            {
              regex: '^\\.\\./receipts/schema\\.ts$',
              allowTypeImports: true,
              message: 'src/lib/diagrams imports src/lib/receipts/schema.ts as types only.',
            },
          ],
        },
      ],
      'no-restricted-globals': ['error', ...pureGlobals('src/lib/diagrams')],
      'no-restricted-syntax': ['error', ...pureSyntax('src/lib/diagrams')],
    },
  },
  {
    // u9 (NFR10.45): the launch library is pure.
    files: ['src/lib/launch/**/*.ts'],
    rules: {
      'no-restricted-globals': ['error', ...pureGlobals('src/lib/launch')],
      'no-restricted-syntax': ['error', ...pureSyntax('src/lib/launch')],
    },
  },
  {
    // u9 (NFR5.31): imports of the top folder.
    files: ['src/lib/launch/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: launchLibraryPatterns('\\./(?:items/)?[a-z0-9-]+\\.ts', '\\.\\./') },
      ],
    },
  },
  {
    // u9 (NFR5.31): the same list, one folder deeper.
    files: ['src/lib/launch/items/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: launchLibraryPatterns('\\.{1,2}/[a-z0-9-]+\\.ts', '\\.\\./\\.\\./') },
      ],
    },
  },
  {
    // u9 (NFR5.29 to NFR5.31, NFR11.20): the launch scripts read local files only.
    files: ['scripts/launch/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', launchScriptImports(false)],
      'no-restricted-globals': [
        'error',
        ...['fetch', 'WebSocket', 'XMLHttpRequest', 'Bun'].map((name) => ({
          name,
          message: launchScriptMessage,
        })),
      ],
      'no-restricted-syntax': [
        'error',
        ...linkedinEnvSelectors.map((selector) => ({
          selector,
          message: 'The launch scripts read no environment variable.',
        })),
        { selector: 'ImportExpression', message: launchScriptMessage },
      ],
    },
  },
  {
    // u9 TS-U9-4: the one file that starts a process.
    files: ['scripts/launch/check-process.ts'],
    rules: { 'no-restricted-imports': ['error', launchScriptImports(true)] },
  },
  {
    // u6 NFR10.35: record text reaches U6 markup only through escaped interpolation.
    files: ['src/components/diagrams/**/*.astro', 'src/components/slots/**/*.astro'],
    rules: { 'astro/no-set-html-directive': 'error' },
  },
);
