// The Comments tab's side of the pre-screen (WL-2a, lib/prescreen.ts): what there is to look for (the wiki's lessons,
// this script's accepted suggestions and every other script's), which matches were set aside, and the matches for
// the rows as they are now, found again a moment after the typing stops.
import { listNotes, threads, type Thread } from './comments';
import { findScript, listScripts } from './folder';
import { heads } from './lessons.svelte';
import { judge, keepUsed, learntIn, usedOf, type Flag, type Judged, type Learnt } from './notelearn';
import { hideKey, matches, pastFrom, pastOf, pasts, type Match, type Past } from './prescreen';
import { addHide, after, readHides, removeHide, type Decided, type Hide } from './prescreenhides';
import type { Row } from './script';
import { hasWords, type Aside } from './assist';
import { discardScreening, latestScreening, removeScreening } from './screening';

type Where = { root: FileSystemDirectoryHandle; dir: FileSystemDirectoryHandle };
type Now = { title: string; rows: Row[]; threads: Thread[]; numbers: Map<string, number>; older: boolean }; // `older`: an older save is shown

// Every script's accepted suggestions and what its assistant's notes taught (WL-5), read once for the picked folder
// while the page is open: one script after another, so the shared folder is never asked for much at once. Comments already read are kept by the browser.
type Taught = { dir: FileSystemDirectoryHandle; past: Past[] } & Pick<Learnt, 'aside' | 'applied'>;
const everywhere = new WeakMap<FileSystemDirectoryHandle, Promise<Taught[]>>();
const taught = async (dir: FileSystemDirectoryHandle, title: string): Promise<Taught> => {
  const { used, aside, applied } = await learntIn(dir, title);
  return { dir, past: [...threads(await listNotes(dir)).flatMap((t) => pastFrom(t, title) ?? []), ...used], aside, applied };
};
async function acceptedIn(root: FileSystemDirectoryHandle) {
  const found: Taught[] = [];
  for (const info of await listScripts(root)) {
    try {
      const dir = await findScript(root, info.path);
      if (dir) found.push(await taught(dir, info.title));
    } catch {
      // a script still being brought in by the shared folder: left out until the page is opened again
    }
  }
  return found;
}

const MATCHED = ' … '; // between the words a match was made on, as its card shows them
const ELSEWHERE = 30; // the newest notes set aside in other scripts, and as many said to apply: enough to show the team's taste, and a short text

/** Everything past reviews taught, for the text copied to an assistant (lib/assist.ts): the wiki's lessons as last
 *  read (`readLessons`), and every script's accepted suggestions, used swaps and notes judged, as first read for
 *  the folder; the open script's (`dir`) are read again. */
export async function everyPast(root: FileSystemDirectoryHandle, dir: FileSystemDirectoryHandle, title: string, rows: Row[]): Promise<{ past: Past[]; aside: Aside[]; elsewhere: Aside[]; applied: Aside[]; appliedElsewhere: Aside[] }> {
  const all = everywhere.get(root) ?? everywhere.set(root, acceptedIn(root)).get(root)!;
  const scripts = await all.catch(() => (everywhere.delete(root), []));
  const others: Taught[] = [];
  for (const s of scripts) if (!(await s.dir.isSameEntry(dir))) others.push(s);
  // Read again, or as first read while the folder doesn't answer. `used`: one just typed isn't kept yet (`learn`).
  const [here, used, shownIds] = await Promise.all([taught(dir, title), Promise.all([latestScreening(dir), readHides(dir)])])
    .then(([t, [notes, ends]]) => [t, usedOf(judge(notes, rows, ends), title), new Set(notes.map((f) => f.id))] as const)
    .catch(() => [scripts.find((s) => !others.includes(s)) ?? { past: [], aside: [], applied: [] }, [], new Set<string>()] as const);
  // One put right isn't to be flagged again: a match's words must still be there, and a note on a whole row must be
  // in the answer shown (a note's words are looked for as it is copied, lib/assist.ts).
  const byId = new Map(rows.map((row) => [row.id, row]));
  const stands = (a: Learnt['applied'][number]) => {
    const row = byId.get(a.row);
    return !a.done && !!row && (a.lesson ? a.words.split(MATCHED).every((w) => hasWords(row, w)) : !!a.words || shownIds.has(a.id));
  };
  // Only an assistant's notes, or a lesson with a reason: one that didn't fit a row somewhere else says nothing about
  // this script by itself.
  const newest = (all: Learnt['aside']) => all.filter((a) => !a.lesson || (a.why && a.note)).sort((a, b) => b.when.localeCompare(a.when)).slice(0, ELSEWHERE);
  return {
    past: pasts([...heads].flatMap(([path, head]) => pastOf(head, path) ?? []), [...here.past, ...used, ...others.flatMap((s) => s.past)]),
    aside: here.aside,
    applied: here.applied.filter(stands),
    elsewhere: newest(others.flatMap((s) => s.aside)),
    appliedElsewhere: newest(others.flatMap((s) => s.applied)),
  };
}

/** Counts the answers pasted in on this computer (screens/Assistant.svelte): the list reads the folder again. */
export const screened = $state({ n: 0 });
const SETTLE = 6000; // a used swap is kept once it has stood this long, past an Undo (as lib/lessons.svelte.ts)
const WAIT = 400; // after the last change, as the quote marks wait (lib/quotemarks.md)

export class PastLessons {
  found = $state<Match[]>([]);
  #elsewhere = $state<Past[]>([]);
  #hidden = $state.raw<ReadonlyMap<string, Decided>>(new Map());
  #flags = $state<Flag[]>([]);
  /** The assistant's notes (WL-2f) to show, open and resolved (WL-5, lib/notelearn.ts). */
  readonly #judged = $derived.by(() => judge(this.#flags, this.now().rows, this.#hidden));
  readonly flags = $derived(this.#judged.filter((f) => !f.how));
  readonly resolved = $derived(this.#judged.filter((f) => f.how));
  #run = 0;
  #reads = 0; // a read of the notes that started before a discard is dropped
  #asides = 0; // and one of what was set aside, before a Doesn't apply or its Undo
  #looking = false; // such a read is going
  #writing = new Set<string>();

  // Two getters, so reading the folder doesn't follow the typing.
  constructor(readonly where: () => Where, readonly now: () => Now) {}

  /** Reads what was set aside, and the other scripts' accepted suggestions. From an `$effect`: again at each look. */
  read(): void {
    const { root, dir } = this.where();
    const reading = ++this.#reads;
    this.#readAsides(dir);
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

  #readAsides(dir: FileSystemDirectoryHandle): void {
    const reading = ++this.#asides;
    this.#looking = true;
    void readHides(dir).then((hidden) => reading === this.#asides && (this.#hidden = hidden), () => {})
      .finally(() => reading === this.#asides && (this.#looking = false));
  }

  /** Finds the matches again a moment after the rows, the lessons or the comments change. From an `$effect`. */
  look(): () => void {
    const { title, rows, threads: all, numbers } = this.now();
    // A lesson saved from a comment, or a note, still open here is that one: its card is already in the list.
    const open = new Set([...all.filter((t) => !t.resolved && !t.decision).map((t) => t.comment.id), ...this.flags.map((f) => f.id)]);
    const rowAt = new Map([...numbers].map(([id, n]) => [String(n), id]));
    const lessons = [...heads]
      .flatMap(([path, head]) => pastOf(head, path) ?? [])
      .filter((p) => !open.has(p.id))
      // A lesson from this script is never offered on the row it came from (by its number, as the page has it).
      .map((p) => (p.script === title && p.n ? { ...p, row: rowAt.get(p.n) ?? '' } : p));
    const here = all.flatMap((t) => pastFrom(t, title, numbers.get(t.comment.row ?? '') ?? 0) ?? []);
    const used = usedOf(this.resolved, title, numbers);
    const past = pasts(lessons, [...here, ...used, ...this.#elsewhere]);
    const hidden = this.#hidden;
    for (const row of rows) void (row.dialogue, row.onScreen); // found again when a row's words change
    const timer = setTimeout(() => {
      const run = ++this.#run;
      void matches(rows, past, new Set([...hidden].flatMap(([key, h]) => (h.how === 'applies' ? [] : [key])))).then((found) => run === this.#run && (this.found = found), () => {});
    }, WAIT);
    return () => clearTimeout(timer);
  }

  /** Resolves an assistant's note by hand, for everyone (WL-5). Gives the way back, or null when it couldn't be written. */
  resolve(f: Judged, who: string): Promise<(() => Promise<void>) | null> {
    return this.hide(f, who, 'resolved');
  }

  /** The newest decision about a card, as last read or made here. */
  decided(m: Match | Flag): Hide | undefined {
    return this.#hidden.get(hideKey('past' in m ? m.past.id : m.id, m.row));
  }

  /** Adds why to an answer just given (WL-7), dated right after it: what a colleague decided since still counts. */
  async explain(dir: FileSystemDirectoryHandle, m: Match | Flag, said: Hide, why: string, who: string): Promise<boolean> {
    try {
      await addHide(dir, said.lesson, m.row, who, new Date(Date.parse(said.when) + 1), said.how, { why, title: said.title, words: said.words });
    } catch {
      return false;
    }
    if (this.where().dir === dir) this.#readAsides(dir);
    return true;
  }

  /** What was said about one of the app's own matches: that it applies (WL-7), and why. */
  applied(m: Match): Hide | undefined {
    return this.#hidden.get(hideKey(m.past.id, m.row))?.applied;
  }

  /** Takes back that a lesson or a note applies (or doesn't); false when it couldn't be. */
  async unsay(m: Match | Flag, how?: 'applies'): Promise<boolean> {
    try {
      const id = 'past' in m ? m.past.id : m.id;
      await this.#back(this.where().dir, id, m.row, how);
      return this.#hidden.get(hideKey(id, m.row))?.how !== how || !this.#hidden.has(hideKey(id, m.row));
    } catch {
      return false;
    }
  }

  /** Opens a note resolved by hand again; false when it couldn't be. */
  async reopen(f: Judged): Promise<boolean> {
    try {
      await this.#back(this.where().dir, f.id, f.row, f.end?.how);
      return this.#hidden.get(hideKey(f.id, f.row))?.how !== f.end?.how;
    } catch {
      return false;
    }
  }

  /** A swap typed into its row is kept as used (WL-5), so it teaches like an accepted suggestion, whichever computer
   *  sees it first. From an `$effect`: written once it has stood a moment. */
  learn(who: string): (() => void) | void {
    const used = this.resolved.filter((f) => f.how === 'used' && !f.end);
    if (!used.length || this.now().older) return; // an older save's rows say nothing about now
    const timer = setTimeout(() => used.forEach((f) => void this.hide(f, who, 'used')), SETTLE);
    return () => clearTimeout(timer);
  }

  async #back(dir: FileSystemDirectoryHandle, id: string, row: string, how?: Hide['how']): Promise<void> {
    await removeHide(dir, id, row, how);
    const left = await readHides(dir); // an earlier decision counts again, and a file the drive kept still does
    this.#asides++;
    if (this.where().dir === dir) this.#hidden = left;
  }

  /** "Doesn't apply": sets the match aside for everyone; `how` for a note resolved, or either said to
   *  apply, instead. Gives the way back (Undo), or null when it couldn't be written. */
  async hide(m: Match | Flag, who: string, how?: Hide['how']): Promise<(() => Promise<void>) | null> {
    const { dir } = this.where();
    const id = 'past' in m ? m.past.id : m.id;
    const key = hideKey(id, m.row);
    const had = this.#hidden.get(key);
    if (this.#writing.has(key) || (had && had.how === how)) return async () => {}; // a second press: already done
    this.#writing.add(key);
    try {
      // After the one before it, however this computer's clock runs: the newest counts.
      const now = new Date(Math.max(Date.now(), (Date.parse(had?.when ?? '') || 0) + 1));
      const end = await addHide(dir, id, m.row, who, now, how, 'past' in m && how !== 'resolved' ? { title: m.past.title, words: m.on.join(MATCHED) } : {});
      this.#asides++;
      this.#hidden = new Map([...this.#hidden, [key, after(had, end)]]);
      if (this.#looking && this.where().dir === dir) this.#readAsides(dir); // the read just dropped, again
      if (how !== 'applies') this.found = this.found.filter((f) => f !== m); // gone at once, not after the next look
      return () => this.#back(dir, id, m.row, how);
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
    const { rows, older } = this.now();
    try {
      if (!older) await keepUsed(dir, rows, who);
      const name = await discardScreening(dir, flags[0].id.split('#')[0], who);
      this.#reads++; // a read that began before the write would bring them back
      if (this.#flags === flags) this.#flags = []; // a newer answer read in the meantime stays
      screened.n++;
      return async () => (await removeScreening(dir, name), void screened.n++);
    } catch {
      return null;
    }
  }
}
