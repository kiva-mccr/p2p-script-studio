// The team's sources and wiki pages (AP-8), read from the wiki folder at the top of the picked folder:
// `wiki/sources/<key>.md` one per source (with its excerpt picture beside it), `wiki/citations.json` the team's
// settings (the mark, the list's style), and every other `wiki/**/*.md` a page that can be cited. See docs/wiki.md.

import { listing, readFile, readText } from './read';
import { DEFAULT_SETTINGS, keyFor, markFor, readSource, writeSource, type CiteKit, type CiteSettings, type Source, type WikiPage } from './cite';
import { subdir } from './dirs';
import { writeFile } from './files';
import { inTurn } from './inturn';
import { titleOf } from './wikilines';
import { usable } from './usable';

const WIKI = 'wiki';
const SOURCES = 'sources';
const SETTINGS = 'citations.json';

// What Write, Review and Print show. Filled by `loadCites` when a script opens; changed as sources are saved.
export const cites = $state<{ sources: Source[]; pages: WikiPage[]; settings: CiteSettings }>({
  sources: [],
  pages: [],
  settings: { ...DEFAULT_SETTINGS },
});

async function folder(root: FileSystemDirectoryHandle, path: string[], create: boolean): Promise<FileSystemDirectoryHandle | null> {
  let dir = root;
  try {
    for (const name of path) dir = await subdir(dir, name, create);
    return dir;
  } catch {
    return null;
  }
}

async function text(dir: FileSystemDirectoryHandle, name: string): Promise<string | null> {
  try {
    return await readText(dir, name);
  } catch {
    return null; // gone, or still being brought in by the shared folder
  }
}


// Reads the wiki's sources, pages and settings into `cites`. A folder with no wiki has none (and the defaults).
export async function loadCites(root: FileSystemDirectoryHandle): Promise<void> {
  const wiki = await folder(root, [WIKI], false);
  if (!wiki) return void Object.assign(cites, { sources: [], pages: [], settings: { ...DEFAULT_SETTINGS } });
  const [sources, pages, settings] = await Promise.all([readSources(wiki), readPages(wiki, []), readSettings(wiki)]);
  Object.assign(cites, { sources, pages, settings });
}

async function readSources(wiki: FileSystemDirectoryHandle): Promise<Source[]> {
  const dir = await folder(wiki, [SOURCES], false);
  if (!dir) return [];
  const names: string[] = [];
  for (const { name } of await listing(dir)) if (name.endsWith('.md')) names.push(name);
  const found = await Promise.all(names.map(async (name) => {
    const body = await text(dir, name);
    return body === null || !body.trim() ? null : readSource(name.slice(0, -3), body);
  }));
  return found.filter((s): s is Source => !!s).sort((a, b) => (a.title || a.key).localeCompare(b.title || b.key));
}

async function readPages(dir: FileSystemDirectoryHandle, path: string[]): Promise<WikiPage[]> {
  const pages: WikiPage[] = [];
  for (const entry of await listing(dir)) {
    if (entry.name.startsWith('.')) continue;
    if (entry.kind === 'directory') {
      if (!path.length && entry.name === SOURCES) continue;
      pages.push(...(await readPages(entry as FileSystemDirectoryHandle, [...path, entry.name])));
    } else if (entry.name.endsWith('.md')) {
      const body = (await text(dir, entry.name)) ?? '';
      const name = entry.name.slice(0, -3);
      pages.push({ key: [WIKI, ...path, name].join('/'), title: titleOf(body, name), start: startOf(body) });
    }
  }
  return pages.sort((a, b) => a.title.localeCompare(b.title));
}

// A page's first words, for the picker and the card: front matter, a heading on top (its title), headings' # and
// marks left out.
function startOf(body: string): string {
  return body.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/^\s*#[^\n]*\n/, '').replace(/^#+\s*/gm, '').replace(/[*_~`>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 200);
}

async function readSettings(wiki: FileSystemDirectoryHandle): Promise<CiteSettings> {
  try {
    const saved = JSON.parse((await text(wiki, SETTINGS)) ?? '{}');
    return {
      mark: saved.mark === 'author-year' ? 'author-year' : 'number',
      style: ['apa', 'mla', 'chicago', 'plain'].includes(saved.style) ? saved.style : 'apa',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

// Saves the team's settings (Settings › Citations).
export async function saveSettings(root: FileSystemDirectoryHandle, settings: CiteSettings): Promise<void> {
  cites.settings = { ...settings };
  const wiki = (await folder(root, [WIKI], true))!;
  // In turn: a quick second change (the mark, then the style) could otherwise finish first and be overwritten.
  await saving(() => writeFile(wiki, SETTINGS, JSON.stringify(settings, null, 2) + '\n'));
}
const saving = inTurn();

// Saves a source: a new one (no key) gets one from its title. `picture`: a new excerpt picture, saved beside it.
export async function saveSource(root: FileSystemDirectoryHandle, source: Source, picked?: File): Promise<Source> {
  const picture = picked && (await usable(picked)).file; // itself, or a JPEG for a phone's HEIC (lib/usable.md)
  const dir = (await folder(root, [WIKI, SOURCES], true))!;
  // A new key is never one already used, here or in the folder: a teammate's source saved since the wiki was read
  // isn't in `cites` yet, and would be written over, its picture too (KP-16).
  const used = async () => new Set([...cites.sources.map((s) => s.key), ...(await listing(dir)).map((e) => e.name.replace(/\.[^.]*$/, ''))]);
  const saved = { ...source, key: source.key || keyFor(source.title, await used()) };
  if (picture) {
    const ext = (picture.name.match(/\.([a-z0-9]{1,5})$/i)?.[1] ?? picture.type.split('/')[1] ?? 'png').toLowerCase();
    saved.picture = `${saved.key}.${ext}`;
    await writeFile(dir, saved.picture, picture);
  }
  await writeFile(dir, `${saved.key}.md`, writeSource(saved));
  cites.sources = [...cites.sources.filter((s) => s.key !== saved.key), saved].sort((a, b) => (a.title || a.key).localeCompare(b.title || b.key));
  return saved;
}

// An excerpt picture to show (an object URL, which the caller revokes), or null when it can't be read.
export async function pictureUrl(root: FileSystemDirectoryHandle, name: string): Promise<string | null> {
  if (!name || name.includes('/') || name.startsWith('.')) return null;
  const dir = await folder(root, [WIKI, SOURCES], false);
  try {
    return dir ? URL.createObjectURL(await readFile(dir, name)) : null;
  } catch {
    return null;
  }
}

// A source or page by its key; a page's key may name a heading in it (`wiki/Style guide#Formulas`), and may be typed
// with the page's title in place of its file's name (`wiki/Pros/cons?` for `pros-cons.md` headed "# Pros/cons?").
export function findCite(key: string): Source | WikiPage | undefined {
  const page = key.replace(/#.*$/, '');
  return cites.sources.find((s) => s.key === key) ?? cites.pages.find((p) => p.key === page) ?? cites.pages.find((p) => [...p.key.split('/').slice(0, -1), p.title].join('/') === page);
}

// What Write and Review draw for a script's citations: numbered in order of first use (`citeOrder`). Made from the
// order joined by new lines, so a component can derive it from a string and keep the same kit while typing.
export function citeKit(order: string, root: FileSystemDirectoryHandle): CiteKit {
  const keys = order ? order.split('\n') : [];
  const settings = cites.settings;
  void cites.sources, void cites.pages; // a new source changes the marks
  return { label: (key) => markFor(key, keys, settings, findCite), find: findCite, root };
}
