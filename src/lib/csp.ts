// The Content Security Policy (SE-1): the browser itself refuses anything the app doesn't need, so a script can only
// run from this site and the page can only reach this site and the files site, where the speech models (SE-5) and the big example are
// served from (BX-9).
// Added to index.html as a <meta> tag when the app is built: GitHub Pages can't send headers. A Vite plugin.

import type { Plugin } from 'vite';
import { FILES_SITE } from './filesite.ts';

/** The hash of wavesurfer.js's own <style> (8.1.2). */
export const WAVESURFER_STYLE = "'sha256-x/KmdM/SGREoWmRNaCGscEMcg0v66RABBc4c26fxqKA='";

/** Each directive and what it allows. Anything not named falls back to default-src: nothing. */
export const POLICY: Record<string, string[]> = {
  'default-src': ["'none'"],
  'script-src': ["'self'", "'wasm-unsafe-eval'"], // the speech models run as WebAssembly
  // wavesurfer.js (AS-16d, sound tiles) puts one fixed <style> in its shadow root: allowed by its hash only, never
  // 'unsafe-inline'. csp.test.ts works the hash out again from the installed package, so an update that changes it fails.
  'style-src': ["'self'", WAVESURFER_STYLE],
  'style-src-attr': ["'unsafe-inline'"], // style="…" from Svelte and KaTeX; never a <style> tag or a stylesheet
  'img-src': ["'self'", 'blob:', 'data:'], // pictures from the script's folder are blob: URLs
  'media-src': ["'self'", 'blob:'], // takes and video clips from the folder
  'font-src': ["'self'", 'data:'], // KaTeX's fonts, one inlined in its CSS
  // data: is the example's small files that Vite builds into the app; the files site holds the speech models and the
  // big example (BX-9, lib/filesite.md)
  'connect-src': ["'self'", 'blob:', 'data:', FILES_SITE.replace(/\/$/, '')],
  'worker-src': ["'self'", 'blob:'],
  'manifest-src': ["'self'"],
  'frame-src': ["'self'"], // the wiki's calculators run in sandbox.html, a locked frame of this site (AP-69)
  'object-src': ["'none'"],
  'base-uri': ["'none'"],
  'form-action': ["'none'"],
};

/** sandbox.html's own policy (AP-69; plugins run under it too, PL-1a): the wiki's calculators and simulations are the team's own HTML, so their inline
 * scripts run; but only inside a frame with `sandbox="allow-scripts"` (no origin of its own: no folder, no storage,
 * no reaching the app), and nothing at all from the network. public/sandbox.html carries it as a meta tag. */
export const SANDBOX_POLICY: Record<string, string[]> = {
  'default-src': ["'none'"],
  'script-src': ["'unsafe-inline'", "'unsafe-eval'"], // a calculator is inline script; nothing it can reach
  'style-src': ["'unsafe-inline'"],
  'img-src': ['data:', 'blob:'],
  'media-src': ['data:', 'blob:'],
  'font-src': ['data:'],
  'base-uri': ["'none'"],
  'form-action': ["'none'"],
};

export function policy(p: Record<string, string[]> = POLICY): string {
  return Object.entries(p).map(([name, values]) => `${name} ${values.join(' ')}`).join('; ');
}

/** The tags put first in <head>: the policy, and no Referer sent with links to other sites. */
export function cspTags(): string {
  return `<meta http-equiv="Content-Security-Policy" content="${policy()}" />\n    <meta name="referrer" content="no-referrer" />`;
}

/** Build only: Vite's dev server runs inline scripts of its own (hot reload) that the policy would stop. */
export function csp(): Plugin {
  return {
    name: 'studio-csp',
    apply: 'build',
    transformIndexHtml: (html) => html.replace(/(<meta charset="utf-8" \/>)/, `$1\n    ${cspTags()}`),
  };
}
