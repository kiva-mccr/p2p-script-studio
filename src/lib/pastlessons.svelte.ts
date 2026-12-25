// The Comments tab's side of the pre-screen (WL-2a, lib/prescreen.ts): what there is to look for (the wiki's lessons,
// this script's accepted suggestions and every other script's), which matches were set aside, and the matches for
// the rows as they are now, found again a moment after the typing stops.
import { listNotes, threads, type Thread } from './comments';
import { findScript, listScripts } from './folder';
import { heads } from './lessons.svelte';
import { hideKey, matches, pastFrom, pastOf, pasts, type Match, type Past } from './prescreen';
import { addHide, readHides, removeHide } from './prescreenhides';
import type { Row } from './script';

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

const WAIT = 400; // after the last change, as the quote marks wait (lib/quotemarks.md)

export class PastLessons {
  found = $state<Match[]>([]);
  #elsewhere = $state<Past[]>([]);
  #hidden = $state<ReadonlySet<string>>(new Set());
  #run = 0;

  // Two getters, so reading the folder doesn't follow the typing.
  constructor(readonly where: () => Where, readonly now: () => Now) {}

  /** Reads what was set aside, and the other scripts' accepted suggestions. From an `$effect`: again at each look. */
  read(): void {
    const { root, dir } = this.where();
    void readHides(dir).then((hidden) => (this.#hidden = hidden), () => {});
    const all = everywhere.get(root) ?? everywhere.set(root, acceptedIn(root)).get(root)!;
    void all.then(async (scripts) => {
      const others: Past[] = [];
      for (const s of scripts) if (!(await s.dir.isSameEntry(dir))) others.push(...s.past);
      if (this.where().dir === dir) this.#elsewhere = others;
    }, () => everywhere.delete(root));
  }

  /** Finds the matches again a moment after the rows, the lessons or the comments change. From an `$effect`. */
  look(): () => void {
    const { title, rows, threads: all, numbers } = this.now();
    // A lesson saved from a comment still open here is that comment: its card is already in the list.
    const open = new Set(all.filter((t) => !t.resolved && !t.decision).map((t) => t.comment.id));
    const lessons = [...heads].flatMap(([path, head]) => pastOf(head, path) ?? []).filter((p) => !open.has(p.id));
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
  async hide(m: Match, who: string): Promise<(() => Promise<void>) | null> {
    const { dir } = this.where();
    const key = hideKey(m.past.id, m.row);
    try {
      const name = await addHide(dir, m.past.id, m.row, who);
      this.#hidden = new Set([...this.#hidden, key]);
      return async () => {
        await removeHide(dir, name);
        this.#hidden = new Set([...this.#hidden].filter((k) => k !== key));
      };
    } catch {
      return null;
    }
  }
}
