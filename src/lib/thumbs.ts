// Small copies of pictures kept in this browser (PF-21, Kiva, 2026-12-08): a picture's preview is made from its file
// once, then from the copy (about 20 KB) without reading the file again, this visit and the next ones. Over a VPN or
// a network drive, reading the full photos was most of the time the asset browser took. A video's still is kept the
// same way (PB-9): making one took 1.4 to 1.9 s a video on Kiva's computer.

import { dbName } from '../appname';
import { browserStore } from './versioncache';

// stamp: the file's size and time, so a changed file is made again. used: the day it was last shown. seconds: a
// video's length (its small copy is its still). pages: a Word file's page count (EX-32, its small copy is page 1).
type More = { seconds?: number; pages?: number };
type Kept = { stamp: string; small: Blob; used: number } & More;

const DAY = 86_400_000;
const UNUSED = 30 * DAY; // a copy not shown for 30 days is dropped
const store = browserStore<Kept>(dbName('thumbs'));
const memory = new Map<string, Kept>(); // this visit's, so a second look needs no IndexedDB read
let swept = false;

/** The key of a picture: its script folder's name (or `wiki`) and its path in that folder. */
export const thumbKey = (folder: string, path: string) => `${folder}/${path}`;

const stampOf = (file: File) => `${file.size}:${file.lastModified}`;

/** The kept small copy of `file` (and a video's length), or null when there is none or the file has changed since. */
export async function keptThumb(key: string, file: File): Promise<({ small: Blob } & More) | null> {
  if (!swept) {
    swept = true;
    void store.sweep((k) => Date.now() - k.used > UNUSED);
  }
  let kept = memory.get(key) ?? (await store.recall([key])).get(key);
  if (!kept || kept.stamp !== stampOf(file)) return null;
  // Marked as used at most once a day, so showing a picture writes nothing most of the time.
  if (Date.now() - kept.used > DAY) void store.keep([[key, (kept = { ...kept, used: Date.now() })]]);
  remember(key, kept);
  return kept;
}

/** Keeps `small` as the small copy of `file` (a video's still, with its length in `seconds`; a Word file's page 1,
 * with its `pages`). */
export function keepThumb(key: string, file: File, small: Blob, more: More = {}) {
  const kept = { stamp: stampOf(file), small, used: Date.now(), ...more };
  remember(key, kept);
  void store.keep([[key, kept]]);
}

// At most 1,000 copies in memory (about 20 MB); the browser's store keeps the rest.
function remember(key: string, kept: Kept) {
  memory.delete(key);
  memory.set(key, kept);
  if (memory.size > 1000) memory.delete(memory.keys().next().value!);
}
