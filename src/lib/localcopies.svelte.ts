// Copies of the open script's big files in the folder on this computer (LF-1c, docs/local-folder.md): a picture, video
// or take is copied the first time its script is open, and read from the copy after, so only the first visit waits
// on the team's folder. The team's folder is still asked for the file's size and date each time: a copy is used only
// while both match, so a changed file is never read stale.

import { knob } from './knobs';
import { local } from './localfolder.svelte';
import { plainFile, readThrough } from './read';
import { keep, recall } from './remember';
import { kind, sensed } from './sense';

const DIR = 'copies';
const LIMIT = 'copies-limit-gb';
export const LIMIT_GB = 10;
export const LIMIT_MAX = 500;
const CHUNK = 4 * 1024 * 1024;
const GB = 1024 ** 3;

const limitFrom = (kept: string): number => (kept !== '' && Number.isFinite(Number(kept)) ? Math.min(LIMIT_MAX, Math.max(0, Math.round(Number(kept)))) : LIMIT_GB);

// waiting: files still to copy. bytes: what the copies take (-1 until counted). limitGb: the most they may take; 0
// turns copying off.
export const copies = $state({ waiting: 0, bytes: -1, limitGb: limitFrom(recall(LIMIT)) });

export function setLimit(gb: number): void {
  copies.limitGb = limitFrom(String(gb));
  keep(LIMIT, String(copies.limitGb));
  void trim();
}

/** A file's copy is named by its date and size in the team's folder: a changed file is another name. */
export function copyName(file: Pick<File, 'name' | 'size' | 'lastModified'>): string {
  const dot = file.name.lastIndexOf('.');
  return `${file.lastModified}-${file.size}${dot > 0 ? file.name.slice(dot) : ''}`;
}

/** Whether a file at `path` (inside the team's folder) of `size` bytes is worth a copy: a big file inside a script's
 * folder. Small ones cost more to look up than to read, and `.studio/`'s records are kept by the browser already
 * (only the files on comments are copied from there). */
export function worthCopy(path: string[], size: number, small = 64 * 1024): boolean {
  const studio = path.indexOf('.studio');
  return size >= small && path.length >= 2 && (studio < 0 || path[studio + 1] === 'files');
}

let team: FileSystemDirectoryHandle | null = null;
let open: string[] | null = null;

/** Told by the app which folder is the team's and which script is open (its path, or null with none: the list, the
 * example). Only the open script's files are copied; a copy already made is used from anywhere. */
export function watchCopies(folder: FileSystemDirectoryHandle | null, script: string[] | null): void {
  team = folder;
  open = folder && script?.length ? script : null;
  readThrough(folder ? copyOf : undefined);
}

const limit = (): number => knob('copies-limit-bytes', copies.limitGb * GB);
const on = (): boolean => local.ok && local.folder !== null && team !== null && limit() > 0;

// The copy's folder: copies/<the file's path>/, the file's own name being the last folder. Null when not there.
async function folderOf(path: string[], create: boolean): Promise<FileSystemDirectoryHandle | null> {
  try {
    let dir = local.folder!;
    for (const part of [DIR, ...path]) dir = await dir.getDirectoryHandle(part, { create });
    return dir;
  } catch (e) {
    if (create) throw e;
    return null;
  }
}

// read.ts's hook: the same file from its copy, or as it came. Never throws.
async function copyOf(handle: FileSystemFileHandle, file: File): Promise<File> {
  const small = knob('copies-from', 64 * 1024);
  if (!on() || file.size < small) return file;
  try {
    const path = await team!.resolve(handle);
    if (!path || !worthCopy(path, file.size, small)) return file;
    const name = copyName(file);
    const dir = await folderOf(path, false);
    const kept = dir && (await dir.getFileHandle(name).then(plainFile, () => null));
    if (kept && kept.size === file.size) return new File([kept], file.name, { type: file.type, lastModified: file.lastModified });
    if (open && open.every((part, i) => path[i] === part)) want(path, name, handle);
  } catch {
    // The folder on this computer moved, or its OK ran out: read from the team's folder as before.
  }
  return file;
}

// Copying waits its turn: one file at a time, started a moment after it was asked for, so the reader that asked
// gets the drive first.
type Job = { path: string[]; name: string; handle: FileSystemFileHandle };
const jobs = new Map<string, Job>();
let working = false;

function want(path: string[], name: string, handle: FileSystemFileHandle) {
  const key = path.join('/');
  if (jobs.has(key)) return;
  jobs.set(key, { path, name, handle });
  copies.waiting = jobs.size;
  if (!working) setTimeout(work, knob('copies-after', 2000));
  working = true;
}

async function work() {
  for (;;) {
    const next = jobs.entries().next().value;
    if (!next) break;
    await make(next[1]).catch(() => {}); // not copied: asked for again the next time it is read
    jobs.delete(next[0]);
    copies.waiting = jobs.size;
  }
  working = false;
  await trim();
}

async function makeNow(job: Job) {
  if (!on()) return;
  const file = await plainFile(job.handle);
  if (copyName(file) !== job.name) return; // changed since it was asked for
  const dir = (await folderOf(job.path, true))!;
  for await (const old of dir.keys()) await dir.removeEntry(old).catch(() => {}); // a copy of the file as it was before
  const writable = await (await dir.getFileHandle(job.name, { create: true })).createWritable();
  try {
    for (let at = 0; at < file.size; at += CHUNK) await writable.write(await file.slice(at, at + CHUNK).arrayBuffer());
    await writable.close();
  } catch (e) {
    await writable.abort().catch(() => {});
    await dir.removeEntry(job.name).catch(() => {}); // a half copy is no copy (its size would give it away too)
    throw e;
  }
  if (copies.bytes >= 0) copies.bytes += file.size;
}
const make = sensed('local copy', makeNow, (job) => ({ file: kind(job.name) }));

type Kept = { dir: FileSystemDirectoryHandle; name: string; size: number; made: number };

async function walk(dir: FileSystemDirectoryHandle, into: Kept[]): Promise<void> {
  for await (const entry of dir.values()) {
    if (entry.kind === 'directory') await walk(entry, into);
    else if (!entry.name.endsWith('.crswap')) {
      const file = await plainFile(entry);
      into.push({ dir, name: entry.name, size: file.size, made: file.lastModified });
    }
  }
}

async function all(): Promise<Kept[]> {
  const kept: Kept[] = [];
  const top = local.ok && local.folder ? await local.folder.getDirectoryHandle(DIR).catch(() => null) : null;
  if (top) await walk(top, kept);
  return kept;
}

/** Counts what the copies take (for Settings). */
async function measureNow(): Promise<void> {
  try {
    copies.bytes = (await all()).reduce((sum, k) => sum + k.size, 0);
  } catch {
    copies.bytes = -1;
  }
}
export const measure = sensed('local copies: measure', measureNow);

// Over the limit, the copies made longest ago go first.
async function trim() {
  if (!local.ok || !local.folder) return;
  try {
    const kept = (await all()).sort((a, b) => a.made - b.made);
    let bytes = kept.reduce((sum, k) => sum + k.size, 0);
    for (const k of kept) {
      if (bytes <= limit()) break;
      await k.dir.removeEntry(k.name);
      bytes -= k.size;
    }
    copies.bytes = bytes;
  } catch {
    // Counted again the next time.
  }
}

/** Removes every copy. The team's folder is never touched: a file is copied again when next read in an open script. */
export async function clearCopies(): Promise<void> {
  jobs.clear();
  copies.waiting = 0;
  await local.folder?.removeEntry(DIR, { recursive: true }).catch(() => {});
  copies.bytes = 0;
}
