// HTML plugins (PL-1a, docs/plugins.md): a tool someone else wrote, kept unchanged in its own folder of `plugins/`
// beside the scripts, with a small plugin.json that says what it is. This file reads that folder, checks a manifest,
// fingerprints a plugin and puts a new one in the folder. It runs in the locked box (public/sandbox.html); what was
// agreed to in this browser is lib/plugged.svelte.ts.
import { subdir, subpath } from './dirs';
import { writeFile, writeText } from './files';
import { exists, freeName, safeName } from './folder';
import { sha256 } from './history';
import { listing, readFile, readText } from './read';
import type { Field } from './comments';

export const PLUGINS_DIR = 'plugins';
export const MANIFEST = 'plugin.json';
export const APP_LIMIT = 50 * 1024 * 1024; // the whole app is handed to the frame as one message
export const ADAPTER_LIMIT = 1024 * 1024;

export type Show = 'tab' | 'window';
/** What a plugin may ask the site for (PL-1c): the open script's words, and to suggest a change to them. */
export type Ask = 'words' | 'suggest';
const ASKS: readonly Ask[] = ['words', 'suggest'];
/** What plugin.json says. `adapter` is a script of the plugin's folder run beside the app ('' for none). */
export type About = { name: string; licence: string; source: string; show: Show; app: string; adapter: string; asks: Ask[] };
/** A plugin in the folder: `id` is its folder's name. */
export type Plugin = About & { id: string };
/** A folder of plugins/: a plugin, or what is wrong with it in plain words. */
export type Found = { id: string; plugin: Plugin | null; problem: string };
/** A plugin read to run: its app's HTML and the fingerprint of its manifest and app together; `licence` is its
 * LICENSE file's words to read before agreeing ('' for none: they are shown, never run, and not in the mark). */
export type Loaded = { plugin: Plugin; html: string; adapter: string; mark: string; licence: string };

/** The files a plugin's licence is found in (PL-3), in this order, any letter case. */
export const LICENCE_FILES = ['license', 'license.txt', 'license.md', 'licence', 'licence.txt', 'licence.md', 'copying', 'copying.txt'];
const LICENCE_SHOWN = 64 * 1024;
/** A licence file's words as shown: the start of it, if it is long. */
export const licenceWords = (text: string): string => text.slice(0, LICENCE_SHOWN).trim();

const words = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
// Nothing that hides what a text is (control and direction marks); a new line and a tab are words' own.
const HIDDEN = /[\u0000-\u0008\u000b-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/;
// A name is one line: it is shown beside what the plugin suggests ("<name> (plugin)"), and must read as it is.
const oneLine = (text: string): boolean => !HIDDEN.test(text) && !/[\n\t]/.test(text);
export const isApp = (name: string): boolean => /^[^./\\:][^/\\:]*\.html?$/i.test(name);
const isAdapter = (name: string): boolean => /^[^./\\:][^/\\:]*\.js$/i.test(name);

/** A web address a link may go to (http or https only), or ''. */
function webAddress(text: string): string {
  try {
    const url = new URL(text);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

/** plugin.json's text as what it says, or what is wrong with it. The folder is the team's, but its text is not
 * trusted: every field is checked, and nothing but these seven is kept. */
export function readManifest(text: string): About | string {
  let said: Record<string, unknown>;
  try {
    said = JSON.parse(text);
  } catch {
    return `${MANIFEST} can't be read (it isn't JSON).`;
  }
  if (!said || typeof said !== 'object' || Array.isArray(said)) return `${MANIFEST} can't be read (it isn't JSON).`;
  const name = words(said.name);
  const licence = words(said.licence) || words(said.license);
  const source = words(said.source);
  const app = words(said.app) || 'index.html';
  if (!name || name.length > 80 || !oneLine(name)) return `${MANIFEST} needs a "name" (up to 80 letters, on one line).`;
  if (!licence || licence.length > 80 || !oneLine(licence)) return `${MANIFEST} needs a "licence", such as MIT.`;
  if (source && (source.length > 500 || !webAddress(source))) return `${MANIFEST}'s "source" must be a web address (https://…).`;
  if (said.show !== 'tab' && said.show !== 'window') return `${MANIFEST} must say "show": "tab" or "window".`;
  if (!isApp(app)) return `${MANIFEST}'s "app" must be an .html file in the plugin's own folder.`;
  const adapter = words(said.adapter);
  if (said.adapter !== undefined && !isAdapter(adapter)) return `${MANIFEST}'s "adapter" must be a .js file in the plugin's own folder.`;
  const asked: unknown = said.asks ?? [];
  if (!Array.isArray(asked) || asked.some((a) => !ASKS.includes(a))) return `${MANIFEST}'s "asks" can only hold "words" and "suggest".`;
  // A plugin that suggests knows the rows it suggests on: asking to suggest alone would let it feel for the words
  // (a refusal says whether a row has them) without the person having agreed to its reading them.
  if (asked.includes('suggest') && !asked.includes('words')) return `${MANIFEST}'s "asks" needs "words" with "suggest".`;
  return { name, licence, source: source && webAddress(source), show: said.show, app, adapter, asks: ASKS.filter((a) => asked.includes(a)) };
}

async function pluginsDir(root: FileSystemDirectoryHandle): Promise<FileSystemDirectoryHandle | null> {
  try {
    return await subdir(root, PLUGINS_DIR);
  } catch {
    return null; // no plugins/ yet
  }
}

async function found(dir: FileSystemDirectoryHandle, id: string): Promise<{ at: FileSystemDirectoryHandle; text: string } & Found> {
  const at = await subdir(dir, id);
  let text = '';
  try {
    text = await readText(at, MANIFEST);
  } catch {
    return { at, text, id, plugin: null, problem: `This folder has no ${MANIFEST}.` };
  }
  const about = readManifest(text);
  return typeof about === 'string' ? { at, text, id, plugin: null, problem: about } : { at, text, id, plugin: { ...about, id }, problem: '' };
}

/** Every folder in plugins/, by name: only the manifests are read, never an app. */
export async function listPlugins(root: FileSystemDirectoryHandle): Promise<Found[]> {
  const dir = await pluginsDir(root);
  if (!dir) return [];
  // `__proto__` could never be kept as agreed to (lib/plugged.svelte.ts keeps them by folder name): it is no plugin.
  const ids = (await listing(dir)).filter((h) => h.kind === 'directory' && !h.name.startsWith('.') && h.name !== '__proto__').map((h) => h.name).sort((a, b) => a.localeCompare(b));
  return Promise.all(ids.map(async (id) => (({ id, plugin, problem }) => ({ id, plugin, problem }))(await found(dir, id))));
}

/** The fingerprint of a plugin as agreed to: its manifest, its app and its adapter, so a change to any asks again.
 * With no adapter it is what it was before there were adapters (PL-1a), so nobody is asked again for nothing. */
export async function markOf(manifest: string, html: string, adapter: string | null = null): Promise<string> {
  const mark = await sha256(`${manifest}\n${html}`);
  return adapter === null ? mark : sha256(`${mark}\n${adapter}`);
}

/** The words of the licence file in a plugin's folder, or '' (none, or it can't be read). */
async function licenceIn(at: FileSystemDirectoryHandle): Promise<string> {
  try {
    const names = new Map((await listing(at)).filter((h) => h.kind === 'file').map((h) => [h.name.toLowerCase(), h.name]));
    const name = LICENCE_FILES.map((n) => names.get(n)).find(Boolean);
    return name ? licenceWords(await (await readFile(at, name)).slice(0, LICENCE_SHOWN).text()) : '';
  } catch {
    return '';
  }
}

/** One plugin read to run, or what is wrong with it. */
export async function loadPlugin(root: FileSystemDirectoryHandle, id: string): Promise<Loaded | string> {
  const dir = await pluginsDir(root);
  let got: Awaited<ReturnType<typeof found>>;
  try {
    if (!dir) throw new Error('gone');
    got = await found(dir, id);
  } catch {
    return `plugins/${id} is no longer in the folder.`;
  }
  if (!got.plugin) return got.problem;
  try {
    const file = await readFile(got.at, got.plugin.app);
    if (file.size > APP_LIMIT) return `${got.plugin.app} is over 50 MB, too big to run here.`;
    const html = await file.text();
    let adapter: string | null = null;
    if (got.plugin.adapter) {
      try {
        const script = await readFile(got.at, got.plugin.adapter);
        if (script.size > ADAPTER_LIMIT) return `${got.plugin.adapter} is over 1 MB, too big for an adapter.`;
        adapter = await script.text();
      } catch {
        return `Can't find ${got.plugin.adapter} in plugins/${id}.`;
      }
    }
    return { plugin: got.plugin, html, adapter: adapter ?? '', mark: await markOf(got.text, html, adapter), licence: await licenceIn(got.at) };
  } catch {
    return `Can't find ${got.plugin.app} in plugins/${id}.`;
  }
}

/** What the New plugin form says of one: an app by itself, with no adapter and nothing asked for. */
type Fresh = Pick<About, 'name' | 'licence' | 'source' | 'show'>;

/** The name an app gives itself (its <title>), to start the form with. Read as text: nothing of it runs. */
export function titleOf(html: string): string {
  const title = /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] ?? '';
  return title.replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().slice(0, 80);
}

/** What stops a new plugin being put in the folder, in plain words, or '': the same checks it is read with, so the
 * form can't write a plugin that is then refused for everyone. */
export function refused(file: File, about: Fresh): string {
  if (!/\.html?$/i.test(file.name)) return 'A plugin is an .html file.';
  if (file.size > APP_LIMIT) return `${file.name} is over 50 MB, too big to run here.`;
  return refusedAbout(about);
}

/** What stops the form's words being a plugin's (PL-3: also for one from a zip), or ''. */
export function refusedAbout(about: Fresh): string {
  if (!about.name || !about.licence) return 'Give it a name and say its licence (such as MIT).';
  const read = readManifest(JSON.stringify({ ...about, app: 'index.html' }));
  return typeof read !== 'string' ? '' : /source/.test(read) ? 'Its source must be a web address (https://…), or left empty.' : read;
}

/** Puts a new plugin in plugins/: a folder named after it, holding the app as it came and its plugin.json (written
 * last, so a half-made folder never lists as a plugin). Never over a folder already there. Returns its id. */
export async function addPlugin(root: FileSystemDirectoryHandle, file: File, about: Fresh): Promise<string> {
  // Through freeName, so a name the shared folder can't keep (What?.html) is made one it can.
  const app = await freeName(isApp(file.name) ? file.name : 'index.html', () => false);
  return putPlugin(root, about.name, [{ path: [app], data: file }], JSON.stringify({ ...about, app }, null, 2) + '\n');
}

/** A file of a new plugin: where it goes in the plugin's folder (each part a plain name), and its bytes. */
export type PluginFile = { path: string[]; data: Blob };

/** Puts a new plugin's files in a new folder of plugins/ named after it, plugin.json (`manifest`, as given) last.
 * Never over a folder that is there; a plugin.json among `files` is never written. Returns the folder's name. */
export async function putPlugin(root: FileSystemDirectoryHandle, name: string, files: PluginFile[], manifest: string): Promise<string> {
  const dir = await subdir(root, PLUGINS_DIR, true);
  const id = await freeName(safeName(name.replace(/\./g, ' ')) || 'plugin', (n) => exists(dir, n));
  const at = await subdir(dir, id, true);
  for (const { path, data } of files) {
    if (path.length === 1 && path[0].toLowerCase() === MANIFEST) continue;
    await writeFile(await subpath(at, path.slice(0, -1), true), path[path.length - 1], data);
  }
  await writeText(at, MANIFEST, manifest);
  return id;
}

/** What a plugin is given of a row (PL-1c): its id, its number and its words as they read. Nothing else of the
 * script: no file, no name, no comment. */
export type RowWords = { id: string; n: number; dialogue: string; onScreen: string };
/** A change a plugin suggests, checked. */
export type Suggested = { row: string; field: Exclude<Field, 'files'>; quote: string; replace: string; why: string };

const SUGGEST_LIMIT = 2000;
const WHY_LIMIT = 500;

/** What a plugin sent as a suggestion, as one the site can show, or why not in plain words (the plugin is told).
 * Nothing of it is trusted: it must name a row that is there, quote words that row has now, and offer other words. */
export function checkSuggestion(sent: unknown, rows: RowWords[]): Suggested | string {
  if (!sent || typeof sent !== 'object') return 'A suggestion is { row, field, quote, replace, why }.';
  const { row, field = 'dialogue', quote, replace, why = '' } = sent as Record<string, unknown>;
  if (typeof row !== 'string' || typeof quote !== 'string' || typeof replace !== 'string' || typeof why !== 'string') return 'A suggestion is { row, field, quote, replace, why }, each a text.';
  if (field !== 'dialogue' && field !== 'on_screen') return 'A suggestion\'s "field" is "dialogue" or "on_screen".';
  if (!quote.trim() || quote.length > SUGGEST_LIMIT || replace.length > SUGGEST_LIMIT || why.length > WHY_LIMIT) return `A suggestion's "quote" and "replace" are up to ${SUGGEST_LIMIT} letters, its "why" up to ${WHY_LIMIT}.`;
  if (HIDDEN.test(replace) || HIDDEN.test(why)) return 'A suggestion can\'t hold control characters.';
  // A comment mark is how the script's file keeps a row's id: a plugin's words never bring one.
  if (replace.includes('<!--')) return 'A suggestion can\'t hold "<!--".';
  if (replace === quote) return 'A suggestion\'s "replace" must differ from its "quote".';
  const at = rows.find((r) => r.id === row);
  if (!at) return 'There is no such row.';
  if (!(field === 'on_screen' ? at.onScreen : at.dialogue).includes(quote)) return 'That row doesn\'t have those words (the "quote") now.';
  return { row, field, quote, replace, why: why.trim() };
}
