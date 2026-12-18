// The licences list (LI-1): every open-source piece the website ships, with its licence text, as licences.txt beside
// the site and inside the sealed file (screens/Licences.svelte shows it). rollup-plugin-license reads what is really
// bundled, in the page and in every worker; the few pieces it can't see (a font, a WebAssembly encoder built into a
// package that says MIT, the speech models) are added by hand below. The build fails on a GPL or AGPL piece, or one
// with no licence at all.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import license from 'rollup-plugin-license';
import type { Dependency } from 'rollup-plugin-license';
import type { Plugin } from 'vite';
import { APP_NAME } from '../appname';

const LICENCES_FILE = 'licences.txt';
const VIRTUAL = 'virtual:licences';

type Piece = { name: string; version: string; licence: string; source: string; text: string };

/** GPL and AGPL would bind this MIT app's own code; LGPL, MPL and the permissive ones don't. */
export function allowed(licence: string | null): boolean {
  return !!licence && !/(^|[^L])GPL/i.test(licence.replace(/LGPL/gi, ''));
}

// Pieces offered under a choice of licences, and the one this app takes them under (EX-32: JSZip, which docx-preview
// needs, is "MIT OR GPL-3.0-or-later"; taken as MIT).
const CHOSEN: Record<string, string> = { jszip: 'MIT' };

const sourceOf = (d: Dependency) => (typeof d.repository === 'string' ? d.repository : d.repository?.url) ?? d.homepage ?? '';

// What the plugin can't see. Root-relative paths, read at build time.
const BY_HAND: (Omit<Piece, 'text'> & { file: string })[] = [
  { name: 'LAME MP3 encoder', version: '3.100', licence: 'LGPL-2.0-or-later', source: 'https://sourceforge.net/projects/lame/files/lame/3.100/', file: 'src/licences/lame.txt' },
  { name: 'libheif and libde265 (inside heic-to)', version: '', licence: 'LGPL-3.0', source: 'https://github.com/strukturag/libheif', file: 'src/licences/libheif.txt' },
  { name: 'Inter, the font (@fontsource-variable/inter)', version: '5.3.0', licence: 'OFL-1.1', source: 'https://github.com/rsms/inter', file: 'node_modules/@fontsource-variable/inter/LICENSE' },
  { name: 'Whisper base (speech model, onnx-community/whisper-base_timestamped, from OpenAI\'s whisper-base)', version: '', licence: 'Apache-2.0', source: 'https://huggingface.co/openai/whisper-base', file: 'node_modules/@huggingface/transformers/LICENSE' },
  { name: 'Moonshine base (speech model, onnx-community/moonshine-base-ONNX, from Useful Sensors)', version: '', licence: 'MIT', source: 'https://huggingface.co/UsefulSensors/moonshine-base', file: 'src/licences/moonshine.txt' },
];

const entry = (p: Piece) => [`${p.name} ${p.version}`.trim(), `Licence: ${p.licence}`, ...(p.source ? [`Source: ${p.source}`] : []), '', p.text.trim()].join('\n');

/** licences.txt: a short heading, then each piece, by name. */
export function licencesText(pieces: Piece[]): string {
  const sorted = [...pieces].sort((a, b) => a.name.localeCompare(b.name));
  const head = `${APP_NAME} is open source under the MIT licence: https://github.com/kiva-mccr/p2p-script-studio\n\n` +
    `It is built with these open-source pieces (${sorted.length}), each under its own licence, which follows.`;
  return [head, ...sorted.map(entry)].join(`\n\n${'-'.repeat(72)}\n\n`) + '\n';
}

// The pieces seen so far in this build, page and workers, by name and version.
const seen = new Map<string, Piece>();
function note(deps: Dependency[]) {
  for (const d of deps) {
    if (!d.name) continue;
    // A package without a licence field but with an MIT licence file (svelte-toolbelt) counts as what its file says.
    const licence = CHOSEN[d.name] ?? d.license ?? (/^\s*MIT License/i.test(d.licenseText ?? '') ? 'MIT' : null);
    if (!allowed(licence)) throw new Error(`${d.name}@${d.version} is ${licence ?? 'without a licence'}: GPL, AGPL and unlicensed pieces can't ship in this MIT app (lib/licences.md)`);
    const text = [d.licenseText, d.noticeText].filter(Boolean).join('\n\n') || `${licence} licence; its text is at the source.`;
    seen.set(`${d.name}@${d.version}`, { name: d.name, version: d.version ?? '', licence: licence!, source: sourceOf(d), text });
  }
}

const reader = () => license({ thirdParty: note });

/** For each worker's build (vite.config.ts `worker.plugins`): only notes what it bundles. */
export const licencesWorker = (): Plugin => reader() as Plugin;

/** The website's build: notes the page's pieces and, once the page is bundled (its workers before it), writes
 *  licences.txt beside it. */
export function licences(): Plugin[] {
  return [reader() as Plugin, {
    name: 'studio-licences',
    apply: 'build',
    generateBundle() {
      const root = process.cwd();
      const byHand = BY_HAND.map(({ file, ...p }) => ({ ...p, text: readFileSync(join(root, file), 'utf8') }));
      this.emitFile({ type: 'asset', fileName: LICENCES_FILE, source: licencesText([...seen.values(), ...byHand]) });
    },
  }];
}

/** `virtual:licences`: the sealed file carries the website's licences.txt (built just before it, `npm run build`);
 *  the website and the dev server read the file instead, so theirs is null. */
export function licencesModule(sealed: boolean): Plugin {
  return {
    name: 'studio-licences-module',
    resolveId: (id) => (id === VIRTUAL ? `\0${VIRTUAL}` : null),
    load(id) {
      if (id !== `\0${VIRTUAL}`) return null;
      if (!sealed) return 'export default null;';
      return `export default ${JSON.stringify(readFileSync(join(process.cwd(), 'dist', LICENCES_FILE), 'utf8'))};`;
    },
  };
}
