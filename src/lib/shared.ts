// The shared asset browser (AS-1, mock-up 29): the files and links of every other script in the folder, to reuse.
// A file is copied into this script's assets/; a link is added as the same link.
import { assetList, assetRows } from './assets';
import { addAsset, assetFile, listScripts, readScript } from './folder';
import { parseScript } from './script';
import { subdir } from './dirs';
import { listAssets } from './wiki';
import { eachAtOnce } from './atonce';
import { listing } from './read';

// line: a link's line as its script has it, so it is added the same. rows: the rows that use it. words: those rows'
// words (`excerpt`), for Find (AS-16a).
export type SharedFile = { kind: 'path' | 'link'; name: string; target: string; line: string; uses: number; rows: number[]; words: string };
// here: this script itself, listed first by "Reuse a file…" (#262). wiki: the wiki's own files (AP-69), first of all.
export type SharedScript = { folder: string; title: string; status: string; files: SharedFile[]; here?: boolean; wiki?: boolean };

/** The wiki's files (wiki/assets, AP-69) as a group of the asset browser, or null when it has none. */
export async function wikiGroup(root: FileSystemDirectoryHandle): Promise<SharedScript | null> {
  const names = await listAssets(root);
  if (!names.length) return null;
  const files = names.map((name): SharedFile => ({ kind: 'path', name, target: `assets/${name}`, line: `assets/${name}`, uses: 0, rows: [], words: '' }));
  return { folder: 'wiki', title: 'Wiki', status: '', files, wiki: true };
}

// Every script but `except` (its folder name) that has files, newest edited first: the files in its assets/ folder
// by name, then the links its rows use. A script that can't be read is left out. Scripts are read four at a time
// (PF-21), and `onSome` gets the ones read so far, in order, each time another is read, so the window fills as it goes.
export async function sharedFiles(root: FileSystemDirectoryHandle, except: string,
  onSome: (found: SharedScript[]) => void = () => {}): Promise<SharedScript[]> {
  const scripts = (await listScripts(root)).filter((info) => info.path[0].toLowerCase() !== except.toLowerCase());
  const read: (SharedScript | null | undefined)[] = scripts.map(() => undefined);
  const so = () => read.filter((g): g is SharedScript => !!g);
  await eachAtOnce(scripts, async (info, i) => {
    const folder = info.path[0];
    try {
      const files = await scriptFiles(await subdir(root, folder));
      read[i] = files.length ? { folder, title: info.title, status: info.status, files } : null;
    } catch {
      read[i] = null; // still syncing or unreadable: skip it
    }
    if (read[i]) onSome(so());
  }, 4);
  return so();
}

// One script's files: those in its assets/ folder by name, then the links its rows use, each with the rows using it.
export async function scriptFiles(dir: FileSystemDirectoryHandle): Promise<SharedFile[]> {
  const script = parseScript(await readScript(dir));
  const used = assetList(script);
  const rows = (kind: string, target: string) => used.find((a) => a.kind === kind && a.target === target)?.rows ?? [];
  const said = new Map(assetRows(script).map((r) => [r.n, r.excerpt]));
  const words = (r: number[]) => r.map((n) => said.get(n) ?? '').join(' ');
  const files: SharedFile[] = [];
  for (const name of await assetNames(dir)) {
    const target = `assets/${name}`;
    const r = rows('path', target);
    files.push({ kind: 'path', name, target, line: target, uses: r.length, rows: r, words: words(r) });
  }
  for (const a of used) if (a.kind === 'link') files.push({ kind: 'link', name: a.label, target: a.target, line: a.line.trim(), uses: a.rows.length, rows: a.rows, words: words(a.rows) });
  return files;
}

// Copies a file from another script's folder into this one's assets/. Returns its line for the Files column.
export async function copyShared(root: FileSystemDirectoryHandle, folder: string, file: SharedFile,
  dir: FileSystemDirectoryHandle): Promise<string> {
  if (file.kind === 'link') return file.line;
  const from = await assetFile(await subdir(root, folder), file.target);
  if (!from) throw new Error('gone');
  return addAsset(dir, from);
}

async function assetNames(dir: FileSystemDirectoryHandle): Promise<string[]> {
  let assets: FileSystemDirectoryHandle;
  try {
    assets = await subdir(dir, 'assets');
  } catch {
    return [];
  }
  const names: string[] = [];
  for (const entry of await listing(assets)) if (entry.kind === 'file' && !entry.name.startsWith('.')) names.push(entry.name);
  return names.sort((a, b) => a.localeCompare(b));
}
