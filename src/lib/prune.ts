// Files no row uses (AS-3, mock-up agreed by the user, 2026-12-04): the files in a script's assets/ that no row's
// Files line names, moved out to the script's removed/ folder (the network drive has no Recycle Bin), and back.
import { isAway, WAITS } from './isaway';
import { fileOf, listing } from './read';
import { assetList } from './assets';
import { subdir } from './dirs';
import { exists, freeName } from './folder';
import { writeFile } from './files';
import { versionNames, type Version } from './history';
import { announce } from './news';
import { readVideo } from './published';
import type { Script } from './script';

const REMOVED = 'removed';

export type Unused = { name: string; size: number; file: File };

// The assets/ names a script's rows use, lower case (Windows ignores case, so "Leaf.JPG" in a row uses leaf.jpg).
// A Timeline line only names pictures already in the row's Files, so Files alone says what is used.
export function usedNames(script: Script): Set<string> {
  const names = new Set<string>();
  for (const a of assetList(script)) if (a.kind === 'path' && a.target.startsWith('assets/')) names.add(a.target.slice(7).toLowerCase());
  return names;
}

// The published video's thumbnail in assets/ (video.md, YT-2), lower case; '' when it has none there.
async function thumbnailName(dir: FileSystemDirectoryHandle): Promise<string> {
  const { thumbnail } = await readVideo(dir);
  return thumbnail.startsWith('assets/') ? thumbnail.slice(7).toLowerCase() : '';
}

// The files directly in assets/ that no row names, by name. Folders inside it, files still being written (.crswap),
// hidden files and the published video's thumbnail (YT-2: uploaded, it is in no row) are left alone. A video.md that
// can't be read throws, so a busy folder never offers the thumbnail for clearing out.
export async function unusedFiles(dir: FileSystemDirectoryHandle, script: Script): Promise<Unused[]> {
  let assets: FileSystemDirectoryHandle;
  try {
    assets = await subdir(dir, 'assets');
  } catch {
    return [];
  }
  const used = usedNames(script);
  const thumbnail = await thumbnailName(dir);
  if (thumbnail) used.add(thumbnail);
  const found: Unused[] = [];
  for (const entry of await listing(assets)) {
    if (entry.kind !== 'file' || entry.name.startsWith('.') || entry.name.endsWith('.crswap') || used.has(entry.name.toLowerCase())) continue;
    const file = await fileOf(entry as FileSystemFileHandle).catch(() => null);
    if (file) found.push({ name: entry.name, size: file.size, file });
  }
  return found.sort((a, b) => a.name.localeCompare(b.name));
}

// How many files removed/ holds and their size (Assets says so once every file is used, board B).
export async function removedFiles(dir: FileSystemDirectoryHandle): Promise<{ count: number; bytes: number }> {
  let count = 0;
  let bytes = 0;
  try {
    for (const entry of await listing(await subdir(dir, REMOVED))) {
      if (entry.kind !== 'file' || entry.name.endsWith('.crswap')) continue;
      count++;
      bytes += (await fileOf(entry as FileSystemFileHandle).catch(() => null))?.size ?? 0;
    }
  } catch {
    // no removed/ folder yet
  }
  return { count, bytes };
}

// For each name, the newest version whose text names it: its official name ("r9") when it has one, and its date.
export function lastUsed(versions: Version[], names: string[]): Map<string, { name: string; when: string }> {
  const official = versionNames(versions);
  const found = new Map<string, { name: string; when: string }>();
  for (let i = versions.length - 1; i >= 0 && found.size < names.length; i--) {
    const v = versions[i];
    const text = v.text.toLowerCase();
    for (const n of names) if (!found.has(n) && text.includes(`assets/${n.toLowerCase()}`)) found.set(n, { name: official.get(v.id) ?? '', when: v.when });
  }
  return found;
}

// Moves one file from `from` to `to` under a free name (or as `free`, already known to be free: a rename, AS-10);
// returns that name. The browser's move where it has one (one rename on the drive, however big the file), else a copy
// and a delete.
export async function move(from: FileSystemDirectoryHandle, name: string, to: FileSystemDirectoryHandle, free?: string): Promise<string> {
  if (isAway(from)) throw new Error(WAITS);
  const handle = await from.getFileHandle(name);
  free ??= await freeName(name, (n) => exists(to, n));
  const moving = handle as FileSystemFileHandle & { move?: (dir: FileSystemDirectoryHandle, name: string) => Promise<void> };
  if (typeof moving.move === 'function') {
    try {
      await moving.move(to, free);
      return free;
    } catch {
      // not on this drive or browser: copy below
    }
  }
  await writeFile(to, free, await fileOf(handle));
  await from.removeEntry(name);
  return free;
}

// A file moved out: its name in assets/ and in removed/.
export type Moved = { name: string; as: string };

// Moves the named files from assets/ to removed/. A file that is gone already is skipped.
export async function moveOut(dir: FileSystemDirectoryHandle, names: string[]): Promise<Moved[]> {
  const assets = await subdir(dir, 'assets');
  const removed = await subdir(dir, REMOVED, true);
  const moved: Moved[] = [];
  // Asked again as it moves: a thumbnail chosen since the list was read (its video.md saved a moment later) stays.
  const thumbnail = await thumbnailName(dir);
  for (const name of names) {
    if (name.toLowerCase() === thumbnail) continue;
    try {
      moved.push({ name, as: await move(assets, name, removed) });
    } catch (e) {
      if ((e as DOMException).name !== 'NotFoundError') throw e;
    }
  }
  await announce(dir, 'file');
  return moved;
}

// Undo: each file back from removed/ to assets/ (under its old name, unless that was taken meanwhile).
export async function moveBack(dir: FileSystemDirectoryHandle, moved: Moved[]): Promise<void> {
  const assets = await subdir(dir, 'assets', true);
  const removed = await subdir(dir, REMOVED);
  for (const m of moved) await move(removed, m.as, assets);
  await announce(dir, 'file');
}

// Files a row names that are missing from assets/ but are in removed/ (a teammate's row saved after the move, a
// deleted row brought back) go back to assets/ on their own. Returns whether any did.
export async function bringBack(dir: FileSystemDirectoryHandle, missing: Set<string>): Promise<boolean> {
  const names = [...missing].filter((p) => p.startsWith('assets/') && !p.slice(7).includes('/')).map((p) => p.slice(7));
  if (!names.length) return false;
  let removed: FileSystemDirectoryHandle;
  try {
    removed = await subdir(dir, REMOVED);
  } catch {
    return false;
  }
  const assets = await subdir(dir, 'assets', true);
  let any = false;
  for (const name of names) {
    if (!(await exists(removed, name)) || (await exists(assets, name))) continue;
    await move(removed, name, assets).then(() => (any = true), () => {});
  }
  if (any) await announce(dir, 'file');
  return any;
}
