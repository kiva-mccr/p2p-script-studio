import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseMerge, stampText } from './src/lib/version';
import { marks } from './src/lib/marks';
import { csp } from './src/lib/csp';
import { sri } from './src/lib/sri';
import { box } from './src/lib/boxbuild';
import { sealed, sealedWorker, SEALED_FILE } from './src/lib/sealed';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { APP_NAME } from './src/appname';
import { licences, licencesModule, licencesWorker } from './src/lib/licences';

// The live version (AP-28): only the deploy build (LIVE_BUILD, set in deploy.yml) reads the merge commit.
function liveVersion() {
  if (!process.env.LIVE_BUILD) return null;
  const [message, at] = execSync('git log -1 --format=%B%x00%cI', { encoding: 'utf8' }).split('\0');
  return parseMerge(message, at.trim());
}

// The tab's title is the app's name (AP-70, src/appname.ts), and its icon the logo (src/icon.png), inside the page as
// data: so the sealed file carries it too.
const icon = `data:image/png;base64,${readFileSync(new URL('./src/icon.png', import.meta.url)).toString('base64')}`;
const titled = (): Plugin => ({ name: 'studio-title', transformIndexHtml: (html) => html.replace('%APP_NAME%', APP_NAME).replace('%APP_ICON%', icon) });

// Served at https://p2p-script-studio.kivamccr.xyz/ (custom domain) and, until that redirects, at
// https://kiva-mccr.github.io/Internal-Script-Studio/. Relative paths work at both.
export default defineConfig(({ mode }) => {
  const version = liveVersion();
  const define = { __VERSION__: JSON.stringify(version), __SEALED__: JSON.stringify(mode === 'sealed') };
  // The sealed app (SE-10): `vite build --mode sealed` (after the website's build) adds one HTML file to dist/ that
  // holds the whole app, workers and files included, with a policy that reaches nothing but the picked folder.
  if (mode === 'sealed') {
    return {
      base: './',
      plugins: [titled(), sealed(`dist/${SEALED_FILE}`, stampText(version)), marks(), svelte(), licencesModule(true)],
      define,
      build: {
        outDir: 'node_modules/.sealed',
        emptyOutDir: true,
        assetsInlineLimit: () => true, // every file (fonts, the example, the speech runtime) inside the page
        cssCodeSplit: false,
        modulePreload: false,
        rolldownOptions: { output: { codeSplitting: false } },
      },
      resolve: { alias: [{ find: /^sealed-ort-wasm/, replacement: fileURLToPath(new URL('./node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.jsep.wasm', import.meta.url)) }] },
      worker: { format: 'es' as const, plugins: () => [sealedWorker()], rolldownOptions: { output: { codeSplitting: false } } },
    };
  }
  return {
    base: './',
    plugins: [titled(), marks(), svelte(), csp(), sri(), box(), ...licences(), licencesModule(false)], // marks: each element names its .svelte file, for feedback (AP-48)
    define,
    worker: { plugins: () => [licencesWorker()] }, // the licences list (LI-1) sees what each worker bundles
    test: {
      include: ['tests/unit/**/*.test.ts'],
      // Counting the lines reached (the floor, below) slows the heavy tests two to three times on GitHub's runner:
      // rowspan and layoutmemo, which try hundreds of made-up scripts, passed Vitest's 5 s alone and took 5.1 and 5.8 s
      // with it (PR 775). A ceiling for a test that hangs, not a wait: a test still ends when its work does.
      testTimeout: 20_000,
      // The test floor (LK-3, .claude/rules/tests.md): `npm run floor` (Tests runs it) fails when the unit tests reach a
      // smaller share of a core file's lines than its number here: the share on 2026-12-15, rounded down. A floor only
      // goes up: raise it when a file's share rises; a pull request that lowers one says why. Not the browser tests'
      // reach (saving and the folder are mostly tested there), only what the quick tests hold.
      coverage: {
        provider: 'v8',
        include: ['src/lib/**/*.ts'],
        reporter: ['text-summary'],
        thresholds: {
          lines: 54, // all of src/lib together: 55.4
          'src/lib/script.ts': { lines: 99 },
          'src/lib/version.ts': { lines: 100 },
          'src/lib/exported.ts': { lines: 100 },
          'src/lib/history.ts': { lines: 96 },
          'src/lib/chapters.ts': { lines: 100 },
          'src/lib/joining.ts': { lines: 100 },
          'src/lib/merge.ts': { lines: 100 },
          'src/lib/comments.ts': { lines: 89 },
          'src/lib/timeline.ts': { lines: 100 },
          'src/lib/changefiles.ts': { lines: 80 },
          'src/lib/folder.ts': { lines: 58 },
          'src/lib/saving.svelte.ts': { lines: 55 },
        },
      },
    },
  };
});
