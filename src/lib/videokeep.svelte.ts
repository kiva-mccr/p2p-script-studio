// The timeline's videos kept in memory while a script is open (PF-22, plan agreed by Kiva, 2026-12-08): played from
// the network drive, every cut and seek read the file again over the VPN and a shot often came up black. Each video
// is copied into memory once, in the background, one at a time, nearest the playhead first, and played from there.
// Up to a cap set in Settings (`videoMemory`); past it a video plays from the drive as before.
import { assetFile } from './folder';
import { keep, recall } from './remember';

const KEY = 'video-memory-mb';
export const MEMORY_MB = 1500; // to start with: fits most scripts on a work laptop
export const MEMORY_MAX = 16000;

// The cap in MB, kept in this browser (0: none kept, every video plays from the drive).
export const videoMemory = $state({ mb: memoryFrom(recall(KEY)) });

export function memoryFrom(text: string): number {
  if (text.trim() === '') return MEMORY_MB;
  const n = Math.round(Number(text));
  return Number.isFinite(n) ? Math.min(MEMORY_MAX, Math.max(0, n)) : MEMORY_MB;
}

// A new cap applies at once to the open script: copies past a lower cap go back to playing from the drive (the last
// made first), and videos left out by a higher one are copied.
export function setVideoMemory(mb: number): void {
  if (!Number.isFinite(mb)) return;
  videoMemory.mb = memoryFrom(String(mb));
  keep(KEY, String(videoMemory.mb));
  if (!forDir) return;
  const dir = forDir;
  const copies = [...entries].filter(([, e]) => e.memory).reverse();
  while (copies.length && used() > videoMemory.mb * 1024 * 1024) drop(copies.shift()![0]);
  void keepVideos(dir, listed);
}

// urls: every video's URL by path, kept the whole time the script is open (never revoked before `forgetVideos`, so a
// <video> never holds a dead link): the file on the drive at first, its copy in memory once made. loading: how far
// the copy being made has got (0 to 1), by path. inMemory: the paths copied. total: the script's videos.
export const kept = $state<{ urls: Record<string, string>; loading: Record<string, number>; inMemory: string[]; total: number }>({
  urls: {}, loading: {}, inMemory: [], total: 0,
});

type Entry = { stamp: string; url: string; bytes: number; memory: boolean };
let forDir: FileSystemDirectoryHandle | null = null;
let entries = new Map<string, Entry>();
let stale: string[] = []; // URLs replaced while a <video> may still be playing them: revoked on leaving
let queue: string[] = [];
let listed: string[] = []; // the script's videos, as last asked for
let running = false;
let round = 0; // bumped by forgetVideos: a copy still running for the script left stops

const stampOf = (file: File) => `${file.size}:${file.lastModified}`;
const used = () => [...entries.values()].reduce((sum, e) => sum + (e.memory ? e.bytes : 0), 0);

function publish() {
  kept.urls = Object.fromEntries([...entries].map(([path, e]) => [path, e.url]));
  kept.inMemory = [...entries].filter(([, e]) => e.memory).map(([path]) => path);
}

// The script's videos, in its order: each is opened (its date and size only) and given a URL at once, then copied
// into memory one at a time. Called again when the list changes; a file whose date or size changed is copied again.
export async function keepVideos(dir: FileSystemDirectoryHandle, paths: string[]): Promise<void> {
  if (dir !== forDir) forgetVideos(), (forDir = dir);
  const mine = round;
  listed = paths;
  kept.total = paths.length;
  for (const path of [...entries.keys()]) if (!paths.includes(path)) drop(path);
  for (const path of paths) {
    const file = await assetFile(dir, path);
    if (mine !== round) return;
    const had = entries.get(path);
    if (!file) {
      if (had) drop(path);
      continue;
    }
    if (had?.stamp === stampOf(file)) {
      if (!had.memory && !queue.includes(path)) queue.push(path); // left out by the cap before: tried again
      continue;
    }
    if (had) stale.push(had.url);
    entries.set(path, { stamp: stampOf(file), url: URL.createObjectURL(file), bytes: file.size, memory: false });
    if (!queue.includes(path)) queue.push(path);
  }
  publish();
  copyNext(dir);
}

// Copy this video next (the shot the playhead is at, or about to be).
export function hurry(path: string): void {
  if (!queue.includes(path) || queue[0] === path) return;
  queue = [path, ...queue.filter((p) => p !== path)];
}

async function copyNext(dir: FileSystemDirectoryHandle) {
  if (running) return;
  running = true;
  const mine = round;
  try {
    while (queue.length && mine === round) {
      const path = queue.shift()!;
      const entry = entries.get(path);
      if (!entry || entry.memory) continue;
      if (used() + entry.bytes > videoMemory.mb * 1024 * 1024) continue; // past the cap: it plays from the drive
      const copy = await copyIn(dir, path, entry, mine);
      if (mine !== round) return;
      kept.loading = Object.fromEntries(Object.entries(kept.loading).filter(([p]) => p !== path));
      if (!copy || entries.get(path) !== entry) continue; // unreadable, or replaced while copying (queued again)
      stale.push(entry.url);
      entries.set(path, { ...entry, url: URL.createObjectURL(copy), memory: true });
      publish();
    }
  } finally {
    if (mine === round) running = false;
  }
}

// The file's bytes read into memory, showing how far it has got.
async function copyIn(dir: FileSystemDirectoryHandle, path: string, entry: Entry, mine: number): Promise<Blob | null> {
  try {
    const file = await assetFile(dir, path);
    if (!file || stampOf(file) !== entry.stamp) return null;
    const reader = file.stream().getReader();
    const parts: Uint8Array[] = [];
    let got = 0, shown = 0;
    kept.loading = { ...kept.loading, [path]: 0 };
    for (;;) {
      const { done, value } = await reader.read();
      if (mine !== round) return (reader.cancel().catch(() => {}), null);
      if (done) break;
      parts.push(value);
      got += value.byteLength;
      const part = file.size ? got / file.size : 1;
      if (part - shown >= 0.02) (shown = part), (kept.loading = { ...kept.loading, [path]: part });
    }
    return new Blob(parts as BlobPart[], { type: file.type });
  } catch {
    return null;
  }
}

function drop(path: string) {
  const entry = entries.get(path);
  if (entry) stale.push(entry.url);
  entries.delete(path);
  queue = queue.filter((p) => p !== path);
}

// Leaving the script: every copy and URL is freed.
export function forgetVideos(): void {
  round++;
  running = false;
  for (const e of entries.values()) URL.revokeObjectURL(e.url);
  stale.forEach((u) => URL.revokeObjectURL(u));
  entries = new Map();
  stale = [];
  queue = [];
  listed = [];
  forDir = null;
  kept.urls = {};
  kept.loading = {};
  kept.inMemory = [];
  kept.total = 0;
}
