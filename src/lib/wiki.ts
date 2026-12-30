// The wiki's files (AP-69, docs/wiki.md): pages (`wiki/**/*.md`, a page's path is its title), the pictures and
// calculators they show (`wiki/assets/`), major versions (`wiki/.versions/<page>/<when> <who>.md`, written once) and
// where a page or source is cited. Sources and citations.json are `lib/sources.svelte.ts` (AP-8).

import { listing, readFile } from './read';
import { citedIn, keyFor } from './cite';
import { swapFile, titleOf } from './wikilines';
import { subdir, subpath } from './dirs';
import { freeName, listScripts, readScript, safeName } from './folder';
import { parseScript } from './script';
import { writeFile } from './files';
const WIKI = 'wiki'; // as lib/sources.svelte.ts

const ASSETS = 'assets';
const SOURCES = 'sources';
const VERSIONS = '.versions';

// path: its file's names, "style-guide", or "Guides/recording" for a page in a folder of the wiki. title: its first
// line's `# heading` (`titleOf`), else its file's name.
export type Page = { path: string; title: string; text: string; edited: number };
export type Version = { name: string; when: Date; who: string };
export type Citing = { folder: string; title: string; rows: number[] };

/** A new page's file name (without `.md`): a short slug of its title, as a source's key ("Pros/cons: A or B?" →
 *  `pros-cons-a-or-b`), never one of `taken` (the pages' paths). The title itself is the page's `# heading`. */
export const newPageName = (title: string, taken: string[]) => keyFor(title, new Set(taken.map((p) => p.toLowerCase())), 'page');
/** A page as shown: its folders and its title ("Guides/Pros/cons: A or B?"). */
export const shownPath = (page: { path: string; title: string }) => [...page.path.split('/').slice(0, -1), page.title].join('/');

/** What's wrong with a new page's title, or ''. `taken`: the titles of the pages at the top of the wiki. */
export function badTitle(title: string, taken: string[]): string {
  const t = title.trim();
  if (!t) return 'Give the page a title.';
  if (t.length > 120) return 'That title is too long.';
  if (taken.some((p) => p.toLowerCase() === t.toLowerCase())) return 'There is a page with that title already.';
  return '';
}

/** The page cited by a key (`wiki/Style guide#Numbers` → "Style guide"), or null for a source's key. */
export function pageOf(key: string): string | null {
  return key.startsWith(`${WIKI}/`) ? key.slice(WIKI.length + 1).replace(/#.*$/, '') : null;
}

const parts = (path: string) => path.split('/').filter((p) => p && p !== '.' && p !== '..');

async function wikiDir(root: FileSystemDirectoryHandle, create = false): Promise<FileSystemDirectoryHandle | null> {
  try {
    return await subdir(root, WIKI, create);
  } catch {
    return null;
  }
}

async function text(dir: FileSystemDirectoryHandle, name: string): Promise<{ text: string; edited: number } | null> {
  try {
    const file = await readFile(dir, name);
    return { text: await file.text(), edited: file.lastModified };
  } catch {
    return null; // gone, or still being brought in by the shared folder
  }
}


/** Every page, by title. Sources, assets and versions are not pages. */
export async function listPages(root: FileSystemDirectoryHandle): Promise<Page[]> {
  const wiki = await wikiDir(root);
  if (!wiki) return [];
  const pages: Page[] = [];
  const walk = async (dir: FileSystemDirectoryHandle, path: string[]) => {
    const reads: Promise<void>[] = [];
    for (const entry of await listing(dir)) {
      if (entry.name.startsWith('.')) continue;
      if (entry.kind === 'directory') {
        if (!path.length && (entry.name === SOURCES || entry.name === ASSETS)) continue;
        reads.push(walk(entry as FileSystemDirectoryHandle, [...path, entry.name]));
      } else if (entry.name.endsWith('.md')) {
        reads.push(text(dir, entry.name).then((got) => {
          const name = entry.name.slice(0, -3);
          if (got) pages.push({ path: [...path, name].join('/'), title: titleOf(got.text, name), text: got.text, edited: got.edited });
        }));
      }
    }
    await Promise.all(reads);
  };
  await walk(wiki, []);
  return pages.sort((a, b) => a.path.localeCompare(b.path));
}

/** A page's text, or null when it isn't there (or can't be read yet). */
export async function readPage(root: FileSystemDirectoryHandle, path: string): Promise<string | null> {
  const p = parts(path);
  try {
    const dir = await subpath(root, [WIKI, ...p.slice(0, -1)]);
    return (await text(dir, `${p.at(-1)}.md`))?.text ?? null;
  } catch {
    return null;
  }
}

/** Whether the page's file is there, also when it can't be read yet (`readPage` says null for both). */
export async function pageThere(root: FileSystemDirectoryHandle, path: string): Promise<boolean> {
  const p = parts(path);
  try {
    await (await subpath(root, [WIKI, ...p.slice(0, -1)])).getFileHandle(`${p.at(-1)}.md`);
    return true;
  } catch (e) {
    return (e as DOMException)?.name !== 'NotFoundError';
  }
}

/** Writes a page over (a page is edited like script.md, not written once). */
export async function writePage(root: FileSystemDirectoryHandle, path: string, body: string): Promise<void> {
  const p = parts(path);
  const dir = await subpath(root, [WIKI, ...p.slice(0, -1)], true);
  await writeFile(dir, `${p.at(-1)}.md`, body);
}

/** A major version's file name: when (sortable, safe on Windows) and who. */
export function versionName(when: Date, who: string): string {
  return `${when.toISOString().replace(/:/g, '-').replace(/\.\d+Z$/, 'Z')} ${safeName(who) || 'Someone'}.md`;
}

/** A version file's name read back; null for anything else. */
export function readVersionName(name: string): Version | null {
  const m = /^(\d{4}-\d\d-\d\dT\d\d)-(\d\d)-(\d\d)Z (.+)\.md$/.exec(name);
  if (!m) return null;
  const when = new Date(`${m[1]}:${m[2]}:${m[3]}Z`);
  return isNaN(+when) ? null : { name, when, who: m[4] };
}

const versionsOf = (root: FileSystemDirectoryHandle, path: string, create = false) => subpath(root, [WIKI, VERSIONS, ...parts(path)], create);

/** Keeps the page as it is now as a major version ("Save as a major version"). Written once, never over. */
export async function saveVersion(root: FileSystemDirectoryHandle, path: string, body: string, who: string, when = new Date()): Promise<Version> {
  const dir = await versionsOf(root, path, true);
  const name = versionName(when, who);
  await writeFile(dir, name, body);
  return readVersionName(name)!;
}

/** The page's major versions, newest first. */
export async function listVersions(root: FileSystemDirectoryHandle, path: string): Promise<Version[]> {
  try {
    const dir = await versionsOf(root, path);
    const found: Version[] = [];
    for (const { name } of await listing(dir)) {
      const v = readVersionName(name);
      if (v) found.push(v);
    }
    return found.sort((a, b) => +b.when - +a.when);
  } catch {
    return [];
  }
}

export async function readVersion(root: FileSystemDirectoryHandle, path: string, name: string): Promise<string | null> {
  try {
    return (await text(await versionsOf(root, path), name))?.text ?? null;
  } catch {
    return null;
  }
}

/** The files in wiki/assets, by name. */
export async function listAssets(root: FileSystemDirectoryHandle): Promise<string[]> {
  try {
    const dir = await subpath(root, [WIKI, ASSETS]);
    const names: string[] = [];
    for (const entry of await listing(dir)) if (entry.kind === 'file' && !entry.name.startsWith('.') && !entry.name.endsWith('.crswap')) names.push(entry.name);
    return names.sort((a, b) => a.localeCompare(b));
  } catch {
    return [];
  }
}

/** A file a page shows, by its name: from wiki/assets, else beside the pages. Null when there's none. */
export async function wikiFile(root: FileSystemDirectoryHandle, name: string): Promise<File | null> {
  if (!name || /[\\/]/.test(name) || name.startsWith('.')) return null;
  for (const at of [[WIKI, ASSETS], [WIKI]]) {
    try {
      return await readFile(await subpath(root, at), name);
    } catch {
      // not here
    }
  }
  return null;
}

/** Copies a file into wiki/assets (a name there already gets " 2"; nothing is overwritten). Returns its name. */
export async function addWikiFile(root: FileSystemDirectoryHandle, file: File): Promise<string> {
  const dir = await subpath(root, [WIKI, ASSETS], true);
  const taken = new Set<string>();
  for (const { name: key } of await listing(dir)) taken.add(key.toLowerCase());
  const name = await freeName(file.name, (name) => taken.has(name.toLowerCase()));
  await writeFile(dir, name, file);
  return name;
}

/** Every page that shows the file `old` shows `next` instead (WK-1, Replace by swapping: the old file stays, so a
 * major version still shows what it showed). `except` is a page open in its own box, which changes its own text and
 * saves it itself. How many pages changed, and how many couldn't be written (the rest still are). */
export async function swapWikiFile(root: FileSystemDirectoryHandle, old: string, next: string, except = ''): Promise<{ changed: number; failed: number }> {
  let changed = 0;
  let failed = 0;
  for (const page of await listPages(root)) {
    const now = swapFile(page.text, old, next);
    if (now === page.text || page.path === except) continue;
    await writePage(root, page.path, now).then(() => changed++, () => failed++);
  }
  return { changed, failed };
}

/** Makes the wiki folder if there is none, so a first page can be added. */
export async function ensureWiki(root: FileSystemDirectoryHandle): Promise<void> {
  await wikiDir(root, true);
}

/** A citation's key as the wiki counts it: a page without its heading, a source as it is. */
export const citeTarget = (key: string) => (pageOf(key) !== null ? `${WIKI}/${pageOf(key)}` : key);

/** Every citation in the folder's scripts: for each source or page (`citeTarget`), the scripts and rows citing it. */
export async function allCitations(root: FileSystemDirectoryHandle): Promise<Map<string, Citing[]>> {
  const found = new Map<string, Citing[]>();
  await Promise.all((await listScripts(root)).map(async (info) => {
    try {
      const script = parseScript(await readScript(await subpath(root, info.path)));
      const rows = new Map<string, number[]>();
      let n = 0;
      for (const b of script.blocks) {
        if (b.type !== 'row') continue;
        n++;
        for (const key of new Set(citedIn([b.dialogue, b.onScreen, ...b.files].join('\n')).map(citeTarget))) {
          rows.set(key, [...(rows.get(key) ?? []), n]);
        }
      }
      for (const [key, r] of rows) found.set(key, [...(found.get(key) ?? []), { folder: info.path.join('/'), title: info.title, rows: r }]);
    } catch {
      // still syncing or unreadable: skip it
    }
  }));
  for (const list of found.values()) list.sort((a, b) => a.title.localeCompare(b.title));
  return found;
}
