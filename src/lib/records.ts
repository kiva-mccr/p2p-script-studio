// The one record store for `.studio/` (CR-8, the plan agreed 2026-12-09; docs/studio-folder.md): every folder there
// holds small files, each written once under a new name and never changed. A `shelf` is one such folder, described in
// a few lines (its name, what a whole record looks like, how it is written); this file does the rest the same way for
// all: finding the folder, listing finished files in name order, reading a record (null while it is half-written or
// still syncing), writing one, and removing old ones. Names and contents are each folder's own, kept byte for byte
// (`studiofolder.test.ts`).

import { eachAtOnce } from './atonce';
import { studioFolder } from './dirs';
import { patiently, writeFile } from './files';
import { listing, readText } from './read';

type Spec<T> = {
  folder: string; // under `.studio/`: of a script, or of the picked folder (people, news)
  whole: (found: T) => boolean; // a record read in full, of this kind
  text?: (record: T) => string; // how it is written: indented JSON unless said
  patient?: boolean; // tried again quietly before it counts as failed (lib/files.ts `patiently`); else once
  ending?: string; // the files that are records: '.json' unless said
};

export type Shelf<T> = {
  /** The folder, made when `create`; null when it isn't there or can't be read. */
  folder: (dir: FileSystemDirectoryHandle, create?: boolean) => Promise<FileSystemDirectoryHandle | null>;
  /** The finished records' names, sorted (oldest first, for names that start with the time). */
  names: (dir: FileSystemDirectoryHandle) => Promise<string[]>;
  /** One record, or null while it is half-written, still syncing, gone, or not of this kind. */
  read: (dir: FileSystemDirectoryHandle, name: string) => Promise<T | null>;
  /** The named records (all of them by default), read several at once (PF-10), in name order; unreadable ones left out. */
  readAll: (dir: FileSystemDirectoryHandle, names?: string[]) => Promise<[string, T][]>;
  /** Writes a new record under `name`. */
  write: (dir: FileSystemDirectoryHandle, name: string, record: T) => Promise<void>;
  /** Removes a record; one already gone is no matter. */
  remove: (dir: FileSystemDirectoryHandle, name: string) => Promise<void>;
};

const pretty = (record: unknown) => JSON.stringify(record, null, 2) + '\n';
export const line = (record: unknown) => JSON.stringify(record) + '\n';

export function shelf<T>(spec: Spec<T>): Shelf<T> {
  const ending = spec.ending ?? '.json';
  const text = spec.text ?? pretty;
  const folder = (dir: FileSystemDirectoryHandle, create = false) => studioFolder(dir, spec.folder, create);
  const names = async (dir: FileSystemDirectoryHandle) => {
    const at = await folder(dir);
    const found: string[] = [];
    if (at) for (const { name } of await listing(at)) if (name.endsWith(ending)) found.push(name);
    return found.sort();
  };
  const readIn = async (at: FileSystemDirectoryHandle, name: string): Promise<T | null> => {
    try {
      const found = JSON.parse(await readText(at, name));
      return found && typeof found === 'object' && spec.whole(found) ? (found as T) : null;
    } catch {
      return null; // half-written, or the shared folder is still bringing it in: read again next time
    }
  };
  return {
    folder,
    names,
    read: async (dir, name) => {
      const at = await folder(dir);
      return at ? readIn(at, name) : null;
    },
    readAll: async (dir, wanted) => {
      const at = await folder(dir);
      if (!at) return [];
      const list = wanted ?? (await names(dir));
      const found = await eachAtOnce(list, (name) => readIn(at, name));
      return list.flatMap((name, i) => (found[i] ? [[name, found[i]] as [string, T]] : []));
    },
    write: async (dir, name, record) => {
      const at = (await folder(dir, true))!;
      const body = text(record);
      await (spec.patient ? patiently(() => writeFile(at, name, body)) : writeFile(at, name, body));
    },
    remove: async (dir, name) => {
      await (await folder(dir))?.removeEntry(name).catch(() => {});
    },
  };
}
