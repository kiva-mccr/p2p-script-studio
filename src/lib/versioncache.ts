// History files are written once and never changed (docs/studio-folder.md), so a file read once need not be read
// again (HI-3): kept in memory for this visit, and in this browser (IndexedDB) for the next ones.

import { createStore, delMany, entries, getMany, setMany, type UseStore } from 'idb-keyval';
import { dbName } from '../appname';
import type { Version } from './history';

const DB = dbName('history');
const STORE = 'versions'; // every browserStore's one object store

// This visit's: per script folder, by file name. Repeated reads of the same script then only list the folder.
const memory = new WeakMap<FileSystemDirectoryHandle, Map<string, Version>>();

export function remembered(dir: FileSystemDirectoryHandle): Map<string, Version> {
  let known = memory.get(dir);
  if (!known) memory.set(dir, (known = new Map()));
  return known;
}

// The browser's key for a file: its script folder's name and its own. A file's name holds the second it was made and
// a random id, so the same name in the same script is the same file: kept versions are found without opening a file.
export const nameKey = (dir: FileSystemDirectoryHandle, name: string) => `${dir.name}/${name}`;

// One object store in this browser's IndexedDB, for idb-keyval's calls. Opening it can throw at once (no IndexedDB
// in Node, storage blocked): that is turned into a refused promise, so every caller's catch hears it.
export function idbStore(db: string, store: string): UseStore {
  const open = createStore(db, store);
  return (mode, work) => Promise.resolve().then(() => open(mode, work));
}

// A store in this browser (IndexedDB, through idb-keyval) of files that never change, by key. Comments use one too
// (PF-9). Storage refused (a private window) or missing (unit tests run in Node): nothing is kept and files are read.
// To drop every entry, give the store a new name (lib/formernames.ts can remove the old one).
export function browserStore<T>(name: string) {
  const store = idbStore(name, STORE);
  return {
    // What an earlier visit kept, by key.
    async recall(keys: string[]): Promise<Map<string, T>> {
      const found = new Map<string, T>();
      try {
        // A hundred at a time, with a pause between, so a script opening with a big History still draws at once.
        for (let i = 0; i < keys.length; i += 100) {
          if (i) await new Promise((resolve) => setTimeout(resolve));
          const part = keys.slice(i, i + 100);
          (await getMany<T | undefined>(part, store)).forEach((got, j) => got !== undefined && found.set(part[j], got));
        }
      } catch {
        // Read from the files instead.
      }
      return found;
    },
    async keep(entries: [string, T][]): Promise<void> {
      if (entries.length) await setMany(entries, store).catch(() => {}); // not kept: read from the files next visit
    },
    // Drops every entry `drop` says is no longer wanted (the small copies not used for 30 days, PF-21).
    async sweep(drop: (value: T) => boolean): Promise<void> {
      try {
        await delMany((await entries<string, T>(store)).filter(([, value]) => drop(value)).map(([key]) => key), store);
      } catch {
        // Swept another visit.
      }
    },
  };
}

// Keyed by name (nameKey). The database is at version 2 in browsers that had version 1's keys (each file's size and
// time), which the upgrade dropped; idb-keyval opens it at whatever version it is.
const versions = browserStore<Version>(DB);
export const recallVersions = versions.recall;
export const keepVersions = versions.keep;
