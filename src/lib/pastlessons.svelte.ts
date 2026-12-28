// The Comments tab's side of the pre-screen (WL-2a, lib/prescreen.ts): what there is to look for (the wiki's lessons,
// this script's accepted suggestions and every other script's), which matches were set aside, and the matches for
// the rows as they are now, found again a moment after the typing stops.
import { listNotes, threads, type Thread } from './comments';
import { findScript, listScripts } from './folder';
import { heads } from './lessons.svelte';
import { hideKey, matches, pastFrom, pastOf, pasts, type Match, type Past } from './prescreen';
import { addHide, readHides, removeHide } from './prescreenhides';
import type { Row } from './script';
import { hasWords, type Note } from './assist';
import { discardScreening, latestScreening, removeScreening } from './screening';

type Where = { root: FileSystemDirectoryHandle; dir: FileSystemDirectoryHandle };
type Now = { title: string; rows: Row[]; threads: Thread[]; numbers: Map<string, number> };

// Every script's accepted suggestions, read once for the picked folder while the page is open: one script after
// another, so the shared folder is never asked for much at once. Comments already read are kept by the browser.
const everywhere = new WeakMap<FileSystemDirectoryHandle, Promise<{ dir: FileSystemDirectoryHandle; past: Past[] }[]>>();
async function acceptedIn(root: FileSystemDirectoryHandle) {
  const found: { dir: FileSystemDirectoryHandle; past: Past[] }[] = [];
  for (const info of await listScripts(root)) {
    try {
      const dir = await findScript(root, info.path);
      if (dir) found.push({ dir, past: threads(await listNotes(dir)).flatMap((t) => pastFrom(t, info.title) ?? []) });
    } catch {
      // a script still being brought in by the shared folder: left out until the page is opened again
    }
  }
  return found;
}

/** Everything past reviews taught, for the text copied to an assistant (lib/assist.ts): the wiki's lessons as last
 *  read (`readLessons`) and every script's accepted suggestions as first read for the folder. */
export async function everyPast(root: FileSystemDirectoryHandle): Promise<Past[]> {
  const all = everywhere.get(root) ?? everywhere.set(root, acceptedIn(root)).get(root)!;
  const scripts = await all.catch(() => (everywhere.delete(root), []));
  return pasts([...heads].flatMap(([path, head]) => pastOf(head, path) ?? []), scripts.flatMap((s) => s.past));
}

/** Counts the answers pasted in on this computer (screens/Assistant.svelte): the list reads the folder again. */
export const screened = $state({ n: 0 });
export type Flag = Note & { id: string };

const WAIT = 400; // after the last change, as the quote marks wait (lib/quotemarks.md)

export class PastLessons {
  found = $state<Match[]>([]);
  #elsewhere = $state<Past[]>([]);
  #hidden = $state<ReadonlySet<string>>(new Set());
  #flags = $state<Flag[]>([]);
  /** The assistant's flags (WL-2f) still to show: not set aside, and on a row that still has the words flagged. */
  readonly flags = $derived.by(() => {
    const rows = new Map(this.now().rows.map((row) => [row.id, row]));
    return this.#flags.filter((f) => {
      const row = rows.get(f.row);
      if (!row || this.#hidden.has(hideKey(f.id, f.row))) return false;
      return !f.words || hasWords(row, f.words);
    });
  });
  #run = 0;
  #reads = 0; // a read of what was set aside that started before a Doesn't apply or its Undo is dropped
  #writing = new Set<string>();

  // Two getters, so reading the folder doesn't follow the typing.
  constructor(readonly where: () => Where, readonly now: () => Now) {}

  /** Reads what was set aside, and the other scripts' accepted suggestions. From an `$effect`: again at each look. */
  read(): void {
    const { root, dir } = this.where();
    const reading = ++this.#reads;
    void readHides(dir).then((hidden) => reading === this.#reads && (this.#hidden = hidden), () => {});
    void latestScreening(dir).then((flags) => reading === this.#reads && (this.#flags = flags), () => {});
    const all = everywhere.get(root) ?? everywhere.set(root, acceptedIn(root)).get(root)!;
    void all.then(async (scripts) => {
      // This script's too: its other branches' (the comments here are the open branch's). A row is only its own
      // in this script: a copied script has the same row ids.
      const others: Past[] = [];
      for (const s of scripts) others.push(...((await s.dir.isSameEntry(dir)) ? s.past : s.past.map((p) => ({ ...p, row: '' }))));
      if (this.where().dir === dir) this.#elsewhere = others;
    }, () => everywhere.delete(root));
  }

  /** Finds the matches again a moment after the rows, the lessons or the comments change. From an `$effect`. */
  look(): () => void {
    const { title, rows, threads: all, numbers } = this.now();
    // A lesson saved from a comment still open here is that comment: its card is already in the list.
    const open = new Set(all.filter((t) => !t.resolved && !t.decision).map((t) => t.comment.id));
    const rowAt = new Map([...numbers].map(([id, n]) => [String(n), id]));
    const lessons = [...heads]
      .flatMap(([path, head]) => pastOf(head, path) ?? [])
      .filter((p) => !open.has(p.id))
      // A lesson from this script is never offered on the row it came from (by its number, as the page has it).
      .map((p) => (p.script === title && p.n ? { ...p, row: rowAt.get(p.n) ?? '' } : p));
    const here = all.flatMap((t) => pastFrom(t, title, numbers.get(t.comment.row ?? '') ?? 0) ?? []);
    const past = pasts(lessons, [...here, ...this.#elsewhere]);
    const hidden = this.#hidden;
    for (const row of rows) void (row.dialogue, row.onScreen); // found again when a row's words change
    const timer = setTimeout(() => {
      const run = ++this.#run;
      void matches(rows, past, hidden).then((found) => run === this.#run && (this.found = found), () => {});
    }, WAIT);
    return () => clearTimeout(timer);
  }

  /** "Doesn't apply": sets the match aside for everyone. Gives the way back (Undo), or null when it couldn't be written. */
  async hide(m: Match | Flag, who: string): Promise<(() => Promise<void>) | null> {
    const { dir } = this.where();
    const id = 'past' in m ? m.past.id : m.id;
    const key = hideKey(id, m.row);
    if (this.#writing.has(key) || this.#hidden.has(key)) return async () => {}; // a second press: already done
    this.#writing.add(key);
    try {
      await addHide(dir, id, m.row, who);
      this.#reads++;
      this.#hidden = new Set([...this.#hidden, key]);
      this.found = this.found.filter((f) => f !== m); // gone at once, not after the next look
      return async () => {
        await removeHide(dir, id, m.row);
        this.#reads++;
        this.#hidden = new Set([...this.#hidden].filter((k) => k !== key));
      };
    } catch {
      return null;
    } finally {
      this.#writing.delete(key);
    }
  }

  /** Discards the assistant's notes (WL-4), for everyone; the app's own matches stay. Gives the way back, or null when
   *  it couldn't be written. */
  async discard(who: string): Promise<(() => Promise<void>) | null> {
    const { dir } = this.where();
    const flags = this.#flags;
    if (!flags.length || this.#writing.has('flags')) return async () => {}; // a second press: already done
    this.#writing.add('flags');
    try {
      const name = await discardScreening(dir, flags[0].id.split('#')[0], who);
      this.#reads++;
      this.#flags = [];
      return async () => (await removeScreening(dir, name), void screened.n++);
    } catch {
      return null;
    } finally {
      this.#writing.delete('flags');
    }
  }
}
