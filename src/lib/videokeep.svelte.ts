// The timeline's videos kept in memory while a script is open (PF-22, plan agreed by Kiva, 2026-12-08): played from
// the network drive, every cut and seek read the file again over the VPN and a shot often came up black. A video is
// copied into memory once, in the background, one at a time, and played from there: only the ones the timeline is
// about to need (CR-5: the one at the playhead and the next few, `want`), never all of them on opening (25 videos
// took 500 MB before the timeline was even looked at). Up to a cap set in Settings (`videoMemory`); past it a video
// plays from the drive as before.
import { assetFile } from './folder';
import { keep, recall } from './remember';
import { patience } from './patience';

const KEY = 'video-memory-mb';
export const MEMORY_MB = 1500; // to start with: fits most scripts on a work laptop
export const MEMORY_MAX = 16000;

// The cap in MB, kept in this browser (0: none kept, every video plays from the drive).
export const videoMemory = $state({ mb: memoryFrom(recall(KEY)) });

function memoryFrom(text: string): number {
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
// the copy being made has got (0 to 1), by path. inMemory: the paths copied. total: those copied and those about to be.
// slow: a copy has gone on over half a second, so the timeline bar says so, and stays a second (KP-44: a quick copy
// flashed the status in for a frame at each cut and View jumped).
export const kept = $state<{ urls: Record<string, string>; loading: Record<string, number>; inMemory: string[]; total: number; slow: boolean }>({
  urls: {}, loading: {}, inMemory: [], total: 0, slow: false,
});
const slow = patience(500, 1000, (on) => (kept.slow = on));

function loading(next: Record<string, number>) {
  kept.loading = next;
  slow.busy(Object.keys(next).length > 0);
}

type Entry = { stamp: string; url: string; bytes: number; memory: boolean };
let forDir: FileSystemDirectoryHandle | null = null;
let entries = new Map<string, Entry>();
let stale: string[] = []; // URLs replaced while a <video> may still be playing them: revoked on leaving
let queue: string[] = []; // wanted and not copied yet, the nearest first
let wanted: string[] = []; // what the timeline is about to need, as last told
let copying = ''; // the one being copied now
let listed: string[] = []; // the script's videos, as last asked for
let running = false;
let round = 0; // bumped by forgetVideos: a copy still running for the script left stops

const stampOf = (file: File) => `${file.size}:${file.lastModified}`;
const used = () => [...entries.values()].reduce((sum, e) => sum + (e.memory ? e.bytes : 0), 0);

function publish() {
  kept.urls = Object.fromEntries([...entries].map(([path, e]) => [path, e.url]));
  kept.inMemory = [...entries].filter(([, e]) => e.memory).map(([path]) => path);
  kept.total = kept.inMemory.length + queue.length + (copying ? 1 : 0);
}

// The script's videos, in its order: each is opened (its date and size only) and given a URL at once (the file on
// the drive). Called again when the list changes; a file whose date or size changed gets a new URL, and is copied
// again if it is wanted.
export async function keepVideos(dir: FileSystemDirectoryHandle, paths: string[]): Promise<void> {
  if (dir !== forDir) forgetVideos(), (forDir = dir);
  const mine = round;
  listed = paths;
  for (const path of [...entries.keys()]) if (!paths.includes(path)) drop(path);
  for (const path of paths) {
    const file = await assetFile(dir, path);
    if (mine !== round) return;
    const had = entries.get(path);
    if (!file) {
      if (had) drop(path);
      continue;
    }
    if (had?.stamp === stampOf(file)) continue;
    if (had) stale.push(had.url);
    entries.set(path, { stamp: stampOf(file), url: URL.createObjectURL(file), bytes: file.size, memory: false });
  }
  want(wanted); // told before the files were opened, or left out by the cap before: tried again
}

/** The videos the timeline is about to need, the nearest first: these are copied next, and nothing else is. One
 * already copied stays until the script is left. */
export function want(paths: string[]): void {
  wanted = paths;
  queue = paths.filter((path, i) => paths.indexOf(path) === i && entries.has(path) && !entries.get(path)!.memory && path !== copying);
  publish();
  if (forDir) void copyNext(forDir);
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
      copying = path;
      const copy = await copyIn(dir, path, entry, mine);
      if (mine !== round) return;
      copying = '';
      loading(Object.fromEntries(Object.entries(kept.loading).filter(([p]) => p !== path)));
      if (copy && entries.get(path) === entry) {
        stale.push(entry.url);
        entries.set(path, { ...entry, url: URL.createObjectURL(copy), memory: true });
      } else if (entries.has(path) && wanted.includes(path) && !queue.includes(path)) queue.push(path); // replaced while copying
      publish();
    }
  } finally {
    if (mine === round) (running = false), publish();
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
    loading({ ...kept.loading, [path]: 0 });
    for (;;) {
      const { done, value } = await reader.read();
      if (mine !== round) return (reader.cancel().catch(() => {}), null);
      if (done) break;
      parts.push(value);
      got += value.byteLength;
      const part = file.size ? got / file.size : 1;
      if (part - shown >= 0.02) (shown = part), loading({ ...kept.loading, [path]: part });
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
  wanted = [];
  copying = '';
  listed = [];
  forDir = null;
  kept.urls = {};
  kept.loading = {};
  slow.stop();
  kept.inMemory = [];
  kept.total = 0;
}
