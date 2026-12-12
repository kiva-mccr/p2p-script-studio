// HTML plugins (PL-1a, docs/plugins.md): a tool someone else wrote, kept unchanged in its own folder of `plugins/`
// beside the scripts, with a small plugin.json that says what it is. This file reads that folder, checks a manifest,
// fingerprints a plugin and puts a new one in the folder. It runs in the locked box (public/sandbox.html); what was
// agreed to in this browser is lib/plugged.svelte.ts.
import { subdir } from './dirs';
import { writeFile, writeText } from './files';
import { exists, freeName, safeName } from './folder';
import { sha256 } from './history';
import { listing, readFile, readText } from './read';

export const PLUGINS_DIR = 'plugins';
const MANIFEST = 'plugin.json';
const APP_LIMIT = 50 * 1024 * 1024; // the whole app is handed to the frame as one message

export type Show = 'tab' | 'window';
/** What plugin.json says. */
export type About = { name: string; licence: string; source: string; show: Show; app: string };
/** A plugin in the folder: `id` is its folder's name. */
export type Plugin = About & { id: string };
/** A folder of plugins/: a plugin, or what is wrong with it in plain words. */
export type Found = { id: string; plugin: Plugin | null; problem: string };
/** A plugin read to run: its app's HTML and the fingerprint of its manifest and app together. */
export type Loaded = { plugin: Plugin; html: string; mark: string };

const words = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
export const isApp = (name: string): boolean => /^[^./\\:][^/\\:]*\.html?$/i.test(name);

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
 * trusted: every field is checked, and nothing but these five is kept. */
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
  if (!name || name.length > 80) return `${MANIFEST} needs a "name" (up to 80 letters).`;
  if (!licence || licence.length > 80) return `${MANIFEST} needs a "licence", such as MIT.`;
  if (source && (source.length > 500 || !webAddress(source))) return `${MANIFEST}'s "source" must be a web address (https://…).`;
  if (said.show !== 'tab' && said.show !== 'window') return `${MANIFEST} must say "show": "tab" or "window".`;
  if (!isApp(app)) return `${MANIFEST}'s "app" must be an .html file in the plugin's own folder.`;
  return { name, licence, source: source && webAddress(source), show: said.show, app };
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

/** The fingerprint of a plugin as agreed to: its manifest and its app, so a change to either asks again. */
export const markOf = (manifest: string, html: string): Promise<string> => sha256(`${manifest}\n${html}`);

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
    return { plugin: got.plugin, html, mark: await markOf(got.text, html) };
  } catch {
    return `Can't find ${got.plugin.app} in plugins/${id}.`;
  }
}

/** The name an app gives itself (its <title>), to start the form with. Read as text: nothing of it runs. */
export function titleOf(html: string): string {
  const title = /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] ?? '';
  return title.replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().slice(0, 80);
}

/** What stops a new plugin being put in the folder, in plain words, or '': the same checks it is read with, so the
 * form can't write a plugin that is then refused for everyone. */
export function refused(file: File, about: Omit<About, 'app'>): string {
  if (!/\.html?$/i.test(file.name)) return 'A plugin is an .html file.';
  if (file.size > APP_LIMIT) return `${file.name} is over 50 MB, too big to run here.`;
  if (!about.name || !about.licence) return 'Give it a name and say its licence (such as MIT).';
  const read = readManifest(JSON.stringify({ ...about, app: 'index.html' }));
  return typeof read !== 'string' ? '' : /source/.test(read) ? 'Its source must be a web address (https://…), or left empty.' : read;
}

/** Puts a new plugin in plugins/: a folder named after it, holding the app as it came and its plugin.json (written
 * last, so a half-made folder never lists as a plugin). Never over a folder already there. Returns its id. */
export async function addPlugin(root: FileSystemDirectoryHandle, file: File, about: Omit<About, 'app'>): Promise<string> {
  const dir = await subdir(root, PLUGINS_DIR, true);
  const id = await freeName(safeName(about.name.replace(/\./g, ' ')) || 'plugin', (name) => exists(dir, name));
  const at = await subdir(dir, id, true);
  const app = await freeName(isApp(file.name) ? file.name : 'index.html', () => false);
  await writeFile(at, app, file);
  await writeText(at, MANIFEST, JSON.stringify({ ...about, app }, null, 2) + '\n');
  return id;
}
