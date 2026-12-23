// Import rules (LK-1, .claude/rules/build-deploy.md): which file may import which, held by dependency-cruiser in
// Tests (`npm run imports`). A rule broken on purpose is changed here, in the same pull request, with its reason.
// Imports of types only are not followed (they are gone once built), as in rules.test.ts before this.
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'start-stays-small',
      comment: 'PF-23 (2026-12-23): the start-up download carries the list, not the windows opened from it. Settings, the Files window and For IT are fetched when first opened (lib/lazy.ts); a plain import would put them back in it.',
      severity: 'error',
      from: { path: '^src/(App\\.svelte|screens/List\\.svelte)$' },
      to: { path: '^src/screens/(Settings|SharedFiles|ForIT)\\.svelte$', dependencyTypesNot: ['dynamic-import'] },
    },
    {
      name: 'lib-never-imports-a-screen',
      comment: 'src/lib is the machinery, src/screens what is drawn: a screen uses lib, never the other way round.',
      severity: 'error',
      from: { path: '^src/lib/' },
      to: { path: '^src/(screens/|App\\.svelte$|main\\.ts$)' },
    },
    {
      name: 'no-new-import-loop',
      comment: 'Two files that import each other can only be read, tested and changed together. The last known loop (History and its chapters, 2026-12-15) is undone: chapters.ts only imports a type from history.ts (code audit 2026-12-23).',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'worker-never-reaches-svelte-state',
      comment: 'A worker never imports a .svelte.ts file, even through another: $state is not defined there (lib/wav.md).',
      severity: 'error',
      from: { path: '\\.worker\\.ts$' },
      to: { path: '\\.svelte\\.ts$', reachable: true },
    },
    {
      name: 'carrying-library-only-through-carrylib',
      comment: 'The carrying library is imported only by lib/carrylib.ts, so the start never holds it (rules/screens.md, AR-7e).',
      severity: 'error',
      from: { path: '^src/', pathNot: '^src/lib/carrylib\\.ts$' },
      to: { path: 'node_modules/@dnd-kit/' },
    },
    {
      name: 'the-app-never-imports-tests-or-scripts',
      comment: 'What ships is src/ alone: tests/ and scripts/ are tools beside it.',
      severity: 'error',
      from: { path: '^src/' },
      to: { path: '^(tests|scripts)/' },
    },
    {
      name: 'the-box-stands-alone',
      comment: 'src/box is built into sandbox.html and runs locked away from the app (lib/sandbox.md): the app never imports it.',
      severity: 'error',
      from: { path: '^src/', pathNot: '^src/box/' },
      to: { path: '^src/box/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: { exportsFields: ['exports'], conditionNames: ['import', 'svelte', 'browser', 'default'] },
  },
};
