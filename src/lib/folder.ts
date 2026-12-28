// Reading and writing inside the picked folder: the scripts in it, one script's script.md, and its assets.
// See docs/script-format.md for the layout.

import { during } from './leaving';
import { listing, readFile, readText } from './read';
import { findSame } from './samefile';
import { addVersion, lastSave } from './history';
import { patiently, writeFile, writeText } from './files';
import { blankRow, frontOf, frontValue, parseScript, rows, writeScript, type Block } from './script';
import { shown } from './shown';
import { announce } from './news';
import { known, subdir, subpath } from './dirs';
import { eachAtOnce } from './atonce';

// `template`: a script to start others from (AP-15), `template: true` in its front matter.
// saved: when the newest History entry was made, which the example's list shows (its made-up dates, KP-81).
export type ScriptInfo = { path: string[]; title: string; status: string; edited: number; who: string; saved?: number; template?: boolean };

const SCRIPT = 'script.md';
// Characters Windows and OneDrive refuse in a file or folder name.
const BAD_NAME = /[\\/:*?"<>|]/g;

// Every folder in the picked folder that holds a script.md, newest edit first.
// Folders are read eight at a time (PF-21, as PF-10): one after another, the asset browser waited on each in turn.
export async function listScripts(root: FileSystemDirectoryHandle): Promise<ScriptInfo[]> {
  const found = await eachAtOnce(await scriptFolders(root), async (dir) => scriptHead(await known(root, dir)));
  return found.filter((info): info is ScriptInfo => !!info).sort((a, b) => b.edited - a.edited);
}

// The folders in the picked folder that may hold a script: every one but `.studio` and the like.
async function scriptFolders(root: FileSystemDirectoryHandle): Promise<FileSystemDirectoryHandle[]> {
  return (await listing(root)).filter((e): e is FileSystemDirectoryHandle => e.kind === 'directory' && !e.name.startsWith('.'));
}

// Every script's title and front matter, newest edit first, without reading its rows or its history (AR-10g: People
// and Credits want only the credits). Eight folders at a time; a script that can't be read (mid-sync) is skipped.
export type ScriptFront = { path: string[]; title: string; edited: number; front: string | null };
export async function scriptFronts(root: FileSystemDirectoryHandle): Promise<ScriptFront[]> {
  const found = await eachAtOnce(await scriptFolders(root), async (dir) => {
    try {
      const file = await fileIn(await known(root, dir), SCRIPT);
      if (!file) return null;
      const front = await frontIn(file);
      return { path: [dir.name], title: frontValue(front, 'title') || dir.name, edited: file.lastModified, front };
    } catch {
      return null;
    }
  });
  return found.filter((f): f is ScriptFront => !!f).sort((a, b) => b.edited - a.edited);
}

// Only the start of the file is read: the front matter is a few lines. A front matter longer than that (a long
// credits line) reads the whole file.
const HEAD = 16 * 1024;
async function frontIn(file: File): Promise<string | null> {
  if (file.size > HEAD) {
    const front = frontOf(await file.slice(0, HEAD).text());
    if (front !== null) return front;
  }
  return frontOf(`${await file.text()}\n`);
}

// One folder's title, status, last edit and editor; null when it holds no script.md.
export async function scriptHead(dir: FileSystemDirectoryHandle): Promise<ScriptInfo | null> {
  const file = await fileIn(dir, SCRIPT);
  if (!file) return null;
  const front = parseScript(await file.text()).front;
  const last = await lastSave(dir);
  return {
    path: [dir.name],
    title: frontValue(front, 'title') || dir.name,
    status: frontValue(front, 'status') || 'draft',
    edited: file.lastModified,
    who: last?.who ?? '',
    ...(last && Number.isFinite(last.when) ? { saved: last.when } : {}),
    template: frontValue(front, 'template') === 'true',
  };
}

// The script folder a link names, or null if there is none.
export async function findScript(root: FileSystemDirectoryHandle, path: string[]): Promise<FileSystemDirectoryHandle | null> {
  return (await scriptAt(root, path))?.dir ?? null;
}

// The same, with its script.md as just found: opening reads its text from it instead of asking the drive again (TS-3).
export async function scriptAt(root: FileSystemDirectoryHandle, path: string[]): Promise<{ dir: FileSystemDirectoryHandle; file: File } | null> {
  let dir: FileSystemDirectoryHandle;
  try {
    dir = await subpath(root, path);
  } catch {
    return null;
  }
  const file = await fileIn(dir, SCRIPT);
  return file && { dir, file };
}

export async function readScript(dir: FileSystemDirectoryHandle): Promise<string> {
  return patiently(async () => readText(dir, SCRIPT));
}

// Only the keeper writes script.md (FX-2, lib/saving.svelte.ts); still retried, since the keeper can change hands.
export async function writeScriptFile(dir: FileSystemDirectoryHandle, text: string): Promise<void> {
  await writeText(dir, SCRIPT, text);
  await announce(dir, 'script');
}

// Makes a new script folder, or a template with `template` (AP-15). It starts with one empty row, or with a copy of
// `from`'s intro, sections and rows (new row ids) and the assets/ files its rows use; never its history, comments,
// takes, plan or credits. Returns the folder's name, or throws a plain-language Error.
export async function createScript(
  root: FileSystemDirectoryHandle,
  name: string,
  author: string,
  { from, template }: { from?: FileSystemDirectoryHandle; template?: boolean } = {},
): Promise<string> {
  const folderName = safeName(name);
  if (!folderName) throw new Error(template ? 'Type a name for the template.' : 'Type a name for the script.');
  if (await exists(root, folderName)) throw new Error(`There is already a script called "${folderName}".`);
  const source = from ? parseScript(await readScript(from)) : null;
  const empty: Block = blankRow();
  const blocks = source?.blocks.length ? source.blocks.map((b) => (b.type === 'row' ? { ...b, id: '' } : b)) : [empty];
  const front = [`title: ${name.trim()}`, 'status: draft', `authors: [${author}]`, ...(template ? ['template: true'] : [])];
  const text = writeScript({ front: front.join('\n'), intro: source?.intro ?? '', blocks });
  const dir = await subdir(root, folderName, true);
  if (from && source) await copyAssets(from, dir, source.blocks);
  await writeScriptFile(dir, text);
  await addVersion(dir, { parents: [], who: author, kind: 'edit', text });
  return folderName;
}

// The assets/ files the rows use, copied to the same paths in the new script; a missing one is skipped.
async function copyAssets(from: FileSystemDirectoryHandle, to: FileSystemDirectoryHandle, blocks: Block[]): Promise<void> {
  const paths = new Set(
    rows({ front: null, intro: '', blocks })
      .flatMap((row) => shown(row).files.map((f) => f.ref))
      .filter((ref) => ref.kind === 'path' && ref.target.startsWith('assets/'))
      .map((ref) => ref.target),
  );
  for (const path of paths) {
    const file = await assetFile(from, path);
    if (!file) continue;
    const parts = path.split('/').filter((p) => p && p !== '.' && p !== '..');
    const at = await subpath(to, parts.slice(0, -1), true);
    await writeFile(at, parts.at(-1)!, file);
  }
}

// Copies a file the person picked into the script's assets/ folder. Returns its path for the Files column.
// `name` (AS-18): the name wanted in place of the file's own (a free one near it, if taken).
export type Copying = { onProgress?: (done: number) => void; signal?: AbortSignal; fresh?: boolean; name?: string };

// A copy of `file` in the script's assets/ folder, under a free name; its Files line. A file already there that is
// the same (AS-4: same bytes, or the same picture with other metadata) is used instead, and nothing is copied. With `onProgress`, the file is
// written in pieces and the bytes written so far are reported after each one; with `signal`, the copy can be stopped,
// and the half-written file is taken away.
export const addAsset = (dir: FileSystemDirectoryHandle, file: File, copying: Copying = {}): Promise<string> => during(addAssetNow(dir, file, copying));
async function addAssetNow(dir: FileSystemDirectoryHandle, file: File, copying: Copying): Promise<string> {
  const assets = await subdir(dir, 'assets', true);
  // `fresh` (PL-1b, what a plugin made): always a new file, even when one there looks the same (the same picture with
  // its metadata taken out is the point of some tools).
  const same = copying.fresh ? null : await findSame(assets, file);
  if (same) return `assets/${same}`;
  const name = await freeName(copying.name ?? file.name, (name) => exists(assets, name));
  if (copying.onProgress || copying.signal) await writeInPieces(assets, name, file, copying);
  else await writeFile(assets, name, file);
  await announce(dir, 'file');
  return `assets/${name}`;
}

/** The newest file named `name` among `names` (WK-1, what Replace swaps out): `name` itself, or the last of the
 * copies made of it one after another ("chart 2.png", "chart 3.png": the unbroken run from 2, so "chart 2024.png", a
 * file of its own, is never taken for a copy). '' when `name` isn't there. Case is ignored, as Windows does. */
export function newestCopy(name: string, names: Iterable<string>): string {
  const { stem, ext } = nameParts(name);
  const there = new Map<string, string>();
  for (const n of names) there.set(n.toLowerCase(), n);
  let newest = there.get((stem + ext).toLowerCase()) ?? '';
  for (let n = 2; newest; n++) {
    const next = there.get(`${stem} ${n}${ext}`.toLowerCase());
    if (!next) break;
    newest = next;
  }
  return newest;
}

/** `newestCopy` among the script's own files. */
export async function newestAsset(dir: FileSystemDirectoryHandle, name: string): Promise<string> {
  try {
    return newestCopy(name, (await listing(await subdir(dir, 'assets'))).map((e) => e.name));
  } catch {
    return ''; // no assets folder yet
  }
}

const PIECE = 4 * 1024 * 1024;

async function writeInPieces(folder: FileSystemDirectoryHandle, name: string, file: File, { onProgress, signal }: Copying) {
  const writable = await (await folder.getFileHandle(name, { create: true })).createWritable();
  try {
    for (let at = 0; at < file.size; at += PIECE) {
      signal?.throwIfAborted();
      await writable.write(file.slice(at, at + PIECE));
      onProgress?.(Math.min(file.size, at + PIECE));
    }
    signal?.throwIfAborted();
    await writable.close();
  } catch (e) {
    await writable.abort().catch(() => {});
    await folder.removeEntry(name).catch(() => {}); // the empty file under its real name, there from the start
    throw e;
  }
}

// Whether a Files line is a copy of a file named `name` made by addAsset: assets/ plus its safe name, or that name
// with " 2", " 3" … (RV-12: "Use in script" shows "In row" while such a line is in the row).
export function isCopyOf(line: string, name: string): boolean {
  const { stem, ext } = nameParts(name);
  if (!line.startsWith('assets/') || !line.endsWith(ext)) return false;
  const rest = line.slice(7, line.length - ext.length);
  return rest === stem || (rest.startsWith(stem + ' ') && /^[1-9]\d*$/.test(rest.slice(stem.length + 1)));
}

// A file inside the script's folder, by its path in the Files column. Null if it is not there.
export async function assetFile(dir: FileSystemDirectoryHandle, path: string): Promise<File | null> {
  const parts = path.split('/').filter((p) => p && p !== '.' && p !== '..');
  try {
    const at = await subpath(dir, parts.slice(0, -1));
    return await readFile(at, parts.at(-1)!);
  } catch {
    return null;
  }
}

export function safeName(name: string): string {
  return name.replace(BAD_NAME, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+/, '').slice(0, 120);
}

// A file's name, safe for the shared folder, and its extension.
function nameParts(fileName: string): { stem: string; ext: string } {
  const dot = fileName.lastIndexOf('.');
  const stem = safeName(dot > 0 ? fileName.slice(0, dot) : fileName) || 'file';
  return { stem, ext: dot > 0 ? fileName.slice(dot).replace(/[\\/:*?"<>|\s]/g, '') : '' };
}

// A free name for a copy of a file: OneDrive's refused characters gone, then " 2", " 3" … before the extension while
// `taken` says the name is used.
export async function freeName(fileName: string, taken: (name: string) => boolean | Promise<boolean>): Promise<string> {
  const { stem, ext } = nameParts(fileName);
  let name = stem + ext;
  for (let n = 2; await taken(name); n++) name = `${stem} ${n}${ext}`;
  return name;
}

export async function fileIn(dir: FileSystemDirectoryHandle, name: string): Promise<File | null> {
  try {
    return await readFile(dir, name);
  } catch {
    return null;
  }
}

export async function exists(dir: FileSystemDirectoryHandle, name: string): Promise<boolean> {
  for (const { name: key } of await listing(dir)) if (key.toLowerCase() === name.toLowerCase()) return true;
  return false;
}
