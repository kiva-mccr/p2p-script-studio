// Pictures made once and shared (Kiva, 2026-12-21: "the reloading of assets between views seems unoptimized"): a
// file's preview (lib/preview.ts) and a storyboard frame (lib/storystills.ts), kept by what they were made from, so
// Write, Review, Assets, History, the timeline and the Storyboard show the same blob URL again instead of reading the
// file and decoding a new one each time they open. quick-lru (MIT) keeps the newest; the oldest are freed past MOST.
// Each key carries the file's size and time (`stampOf`), so a changed file is made again.

import QuickLRU from 'quick-lru';

const MOST = 500;
type Entry = { made: Promise<unknown>; free: (value: any) => void };
const freeLater = (e: Entry) => void e.made.then((v) => v && e.free(v), () => {});
const store = new QuickLRU<string, Entry>({ maxSize: MOST, onEviction: (_key, e) => freeLater(e) });
const shared = new WeakSet<object>();

/** A file's size and time: part of every key, so a changed file is made again. */
export const stampOf = (file: File) => `${file.size}:${file.lastModified}`;

/** The value made for `key`, made (by `make`) only the first time; `free` lets it go once it drops out. A failed make,
 * or one that came back empty (a read over the network drive that failed once, KP-97), is forgotten, so the next ask
 * tries again. */
export function madeOnce<T>(key: string, make: () => Promise<T>, free: (value: T) => void): Promise<T> {
  const kept = store.get(key);
  if (kept) return kept.made as Promise<T>;
  const made = make();
  store.set(key, { made, free });
  // Marked before any caller sees it (reactions run in the order they were added), so `isShared` is true at once.
  const forget = () => store.peek(key)?.made === made && store.delete(key);
  made.then((v) => (v == null ? forget() : void (typeof v === 'object' && shared.add(v))), forget);
  return made;
}

/** Whether `value` came from the store: its callers never free it themselves. */
export const isShared = (value: unknown) => typeof value === 'object' && value !== null && shared.has(value);

/** Frees everything kept (a script left: its pictures aren't needed again soon). */
export function forgetMade() {
  for (const [, e] of store) freeLater(e);
  store.clear();
}
