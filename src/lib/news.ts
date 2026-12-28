// One "what's new" folder for the whole drive (PF-15, docs/studio-folder.md): whoever writes anything in a script
// (a save, script.md, a version, a comment, a take, a file, the plan) also drops a tiny written-once note in the
// picked folder's `.studio/news/`, named after the script. The 5 s check and the script list list that one folder
// and look inside a script only when it has a new note, with a slow full look every 2 minutes for edits made
// outside the app, which leave no note.
import { randomId, stamp } from './files';
import { line, shelf } from './records';
import { subpath } from './dirs';
import { knob } from './knobs';
import { listing } from './read';

const KEEP = 60 * 60 * 1000; // notes older than this (by their name's time) are removed by whoever looks fully
/** A full look this often: what changed outside the app (Notepad, Explorer) left no note. Tests shorten it. */
const FULL_EVERY = knob('full-every', 2 * 60 * 1000);

// Script folders opened in this tab, with the picked folder they're in: only their writes leave a note.
const roots = new WeakMap<FileSystemDirectoryHandle, { root: FileSystemDirectoryHandle; script: string }>();
const mine = new Set<string>(); // notes this tab wrote, which its own Editor needn't look at

/** From now on, writes in `dir` (a script folder in `root`) leave a note. `script`: the script folder's name, for
 * a branch's working copy inside it (HI-4c), whose own name is its id. */
export function follow(root: FileSystemDirectoryHandle, dir: FileSystemDirectoryHandle, script = dir.name) {
  roots.set(dir, { root, script });
}

// The picked folder's `.studio/news/`: <time>_<random>_<script folder>.json, one line of JSON. Only names are read.
// Its listing (`News`) is its own: it must tell a folder it can't read (look at everything) from one not made yet.
type Note = { v: 1; script: string; what: string; when: string };
const notes = shelf<Note>({ folder: 'news', whole: (n) => n.v === 1, text: line, patient: true });
const newsFolder = (root: FileSystemDirectoryHandle) => subpath(root, ['.studio', 'news'], false);

// Told of each note this tab writes: the scripts kept on this computer follow it (lib/mirror.ts). Set from outside.
let told: ((root: FileSystemDirectoryHandle, script: string, what: string) => void) | undefined;
export const heard = (listener: typeof told): void => void (told = listener);

/** A note that `dir` changed: `<time>_<random>_<script folder>.json`. Never throws: a missed note is caught by the
 * next full look. */
export async function announce(dir: FileSystemDirectoryHandle, what: string): Promise<void> {
  const { root, script } = roots.get(dir) ?? {};
  if (!root) return;
  told?.(root, script!, what);
  try {
    const when = new Date();
    const name = `${stamp(when)}_${randomId(6)}_${script}.json`;
    mine.add(name);
    await notes.write(root, name, { v: 1, script: script!, what, when: when.toISOString() });
  } catch {
    // Read-only folder or a busy drive: the full look finds the change.
  }
}

/** The script folder a note is about. */
export function scriptOf(name: string): string {
  return name.split('_').slice(2).join('_').replace(/\.json$/, '');
}

/** Watches the news folder for one reader (the Editor, or the list). */
export class News {
  #seen: Set<string> | null = null;
  #full = 0; // when the last full look started
  #folder: FileSystemDirectoryHandle | undefined; // kept for the visit, so a look is one listing
  constructor(private root: FileSystemDirectoryHandle) {}

  /** The scripts with notes not seen at the last look (yours too unless `skipMine`), or null when everything
   * should be looked at: the first look, a full look due, or the folder unreadable. A full look also removes
   * notes over an hour old. */
  async look(skipMine = false): Promise<Set<string> | null> {
    const full = !this.#seen || Date.now() - this.#full >= FULL_EVERY;
    let names: string[];
    try {
      names = await this.#names();
    } catch {
      this.#seen = null;
      this.#folder = undefined;
      return null;
    }
    const before = this.#seen;
    this.#seen = new Set(names);
    if (full) {
      this.#full = Date.now();
      await tidy(this.root, names);
      return null;
    }
    const fresh = new Set<string>();
    for (const name of names) if (!before!.has(name) && !(skipMine && mine.has(name))) fresh.add(scriptOf(name));
    return fresh;
  }

  // The notes' names, oldest first ([] while nobody has written one). Throws when the folder can't be read.
  async #names(): Promise<string[]> {
    try {
      this.#folder ??= await newsFolder(this.root);
    } catch (e) {
      if ((e as DOMException).name === 'NotFoundError') return [];
      throw e;
    }
    const names: string[] = [];
    // A note being written shows as "name.crswap" until it closes; its real name is there from the start.
    for (const { name } of await listing(this.#folder)) if (name.endsWith('.json')) names.push(name);
    return names.sort();
  }
}

// Notes over an hour old, by the time in their name, removed (two computers removing one at once is harmless).
async function tidy(root: FileSystemDirectoryHandle, names: string[]) {
  const old = stamp(new Date(Date.now() - KEEP));
  const gone = names.filter((n) => n < old);
  if (!gone.length) return;
  for (const name of gone) {
    await notes.remove(root, name);
    mine.delete(name);
  }
}
